import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen, StatusPill } from "../../components/ui";
import { useAuth } from "../../components/auth-provider";
import { requireSupabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type Detail = { id: string; reference_number: string; status: string; description: string; created_at: string; incident_categories: { name: string } | Array<{ name: string }> | null };
type History = { id: string; new_status: string; explanation: string | null; created_at: string };

export default function ReportDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<Detail | null>(null);
  const [history, setHistory] = useState<History[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user || !id) { setLoading(false); return; }
    async function load() {
      try {
        const client = requireSupabase();
        const [{ data: reportData }, { data: historyData }, { data: photoData }] = await Promise.all([
          client.from("reports").select("id, reference_number, status, description, created_at, incident_categories(name)").eq("id", id).maybeSingle(),
          client.from("status_history").select("id, new_status, explanation, created_at").eq("report_id", id).order("created_at"),
          client.from("report_photos").select("storage_path").eq("report_id", id),
        ]);
        setReport(reportData as unknown as Detail | null);
        setHistory((historyData ?? []) as History[]);
        const paths = (photoData ?? []).map((photo) => photo.storage_path);
        const signed = await Promise.all(paths.map(async (path) => { const { data } = await client.storage.from("report-photos").createSignedUrl(path, 3600); return data?.signedUrl ?? ""; }));
        setPhotos(signed.filter(Boolean));
      } catch { setReport(null); }
      finally { setLoading(false); }
    }
    void load();
  }, [id, user]);
  if (!user) return <Screen><BrandHeader title="Report details" /><EmptyState title="Log in required" message="Report details are private to the reporter and authorised staff." /><PrimaryButton title="Log in" onPress={() => router.push("/login")} /></Screen>;
  if (loading) return <Screen><Text style={{ color: colors.slate }}>Loading report…</Text></Screen>;
  if (!report) return <Screen><BrandHeader title="Report details" /><Card><EmptyState title="Report not available" message="It may have been removed or your role may not have access." /></Card></Screen>;
  const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories;
  return <Screen><BrandHeader title={report.reference_number} subtitle={relation?.name ?? "Drainage observation"} /><Card><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.navy, fontSize: 18, fontWeight: "800" }}>Current status</Text><StatusPill status={report.status} /></View><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 16 }}>{report.description}</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 12 }}>Submitted {new Date(report.created_at).toLocaleString()}</Text></Card>{photos.length ? <Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800", marginBottom: 12 }}>Photographs</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{photos.map((uri) => <Image key={uri} source={{ uri }} style={{ width: 100, height: 100, borderRadius: 7 }} />)}</View></Card> : null}<Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800", marginBottom: 14 }}>Status history</Text>{history.map((item) => <View key={item.id} style={{ borderLeftWidth: 2, borderLeftColor: colors.aqua, paddingLeft: 12, marginBottom: 16 }}><Text style={{ color: colors.navy, fontSize: 14, fontWeight: "700", textTransform: "capitalize" }}>{item.new_status.replaceAll("_", " ")}</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 4 }}>{new Date(item.created_at).toLocaleString()}{item.explanation ? ` · ${item.explanation}` : ""}</Text></View>)}</Card></Screen>;
}
