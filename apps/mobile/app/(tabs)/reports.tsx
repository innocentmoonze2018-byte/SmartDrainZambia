import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen, StatusPill } from "../../components/ui";
import { useAuth } from "../../components/auth-provider";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type ReportRow = { id: string; reference_number: string; status: string; created_at: string; incident_categories: { name: string } | Array<{ name: string }> | null };

export default function MyReportsScreen() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase || !user) { setLoading(false); return; }
    Promise.resolve(supabase.from("reports").select("id, reference_number, status, created_at, incident_categories(name)").eq("reported_by", user.id).order("created_at", { ascending: false })).then(({ data }) => { setReports((data ?? []) as unknown as ReportRow[]); setLoading(false); }).catch(() => setLoading(false));
  }, [user]);
  if (!user) return <Screen><BrandHeader title="My reports" /><EmptyState title="Log in to see your reports" message="Your reports are private to your account." /><PrimaryButton title="Log in" onPress={() => router.push("/login")} /></Screen>;
  return <Screen><BrandHeader title="My reports" subtitle="Track observations submitted by your account." />{loading ? <Text style={{ color: colors.slate }}>Loading reports…</Text> : reports.length ? reports.map((report) => { const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories; return <Card key={report.id}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "700" }}>{report.reference_number}</Text><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800", marginTop: 6 }}>{relation?.name ?? "Drainage observation"}</Text><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}><Text style={{ color: colors.slate, fontSize: 12 }}>{new Date(report.created_at).toLocaleDateString()}</Text><StatusPill status={report.status} /></View><View style={{ marginTop: 14 }}><PrimaryButton title="View details" variant="secondary" onPress={() => router.push(`/report-details/${report.id}`)} /></View></Card>; }) : <Card><EmptyState title="No reports yet" message="Reports submitted while logged in will appear here." /></Card>}</Screen>;
}
