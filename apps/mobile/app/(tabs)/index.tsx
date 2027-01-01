import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen, StatusPill } from "../../components/ui";
import { useAuth } from "../../components/auth-provider";
import { getQueuedReports, getReportDraft } from "../../lib/offline";
import { apiUrl, supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type RecordRow = { id: string; reference_number?: string; status: string; title?: string; due_date?: string; created_at: string };

export default function HomeScreen() {
  const { user, role, loading } = useAuth();
  const engineering = ["field_inspector", "engineering_reviewer", "organisation_administrator", "system_administrator"].includes(role);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [queued, setQueued] = useState(0);
  const [draft, setDraft] = useState(false);

  useEffect(() => {
    void getQueuedReports().then((items) => setQueued(items.length));
    void getReportDraft().then((item) => setDraft(Boolean(item && (item.description || item.category))));
    if (!supabase || !user) { setRecords([]); return; }
    const query = engineering
      ? supabase.from("inspections").select("id, status, due_date, created_at").eq("inspector_id", user.id).order("created_at", { ascending: false }).limit(5)
      : supabase.from("reports").select("id, reference_number, status, created_at").eq("reported_by", user.id).order("created_at", { ascending: false }).limit(5);
    Promise.resolve(query).then(({ data }) => setRecords((data ?? []) as unknown as RecordRow[])).catch(() => setRecords([]));
  }, [user, engineering]);

  if (loading) return <Screen><Text style={{ color: colors.slate }}>Loading your workspace…</Text></Screen>;
  if (!user) return <Screen><BrandHeader title={engineering ? "Engineering workspace" : "Welcome to SmartDrain"} subtitle="Log in to access your reports and authorised field tools." /><Card><Text style={{ color: colors.navy, fontSize: 20, fontWeight: "800" }}>Your drainage record starts here.</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 10 }}>Community members can report and track their own observations. Engineering roles are assigned by an administrator.</Text><View style={{ gap: 12, marginTop: 22 }}><PrimaryButton title="Log in" onPress={() => router.push("/login")} /><PrimaryButton title="Create an account" variant="secondary" onPress={() => router.push("/register")} /></View></Card>{apiUrl ? <Text style={{ color: colors.slate, fontSize: 12, textAlign: "center" }}>Connected to the SmartDrain web service.</Text> : <Text style={{ color: colors.amber, fontSize: 12, lineHeight: 18, textAlign: "center" }}>Add the mobile environment variables to enable backend synchronisation.</Text>}</Screen>;

  return <Screen><BrandHeader title={engineering ? "Engineering home" : `Hello${user.user_metadata.full_name ? `, ${user.user_metadata.full_name}` : ""}.`} subtitle={engineering ? "Assigned inspections and field priorities." : "Help make drainage problems visible and actionable."} />{queued > 0 || draft ? <Card style={{ backgroundColor: "#FFF3E3", borderColor: "#F3D3A5" }}><Text style={{ color: "#9A5A0B", fontSize: 14, fontWeight: "700" }}>{queued > 0 ? `${queued} queued report${queued === 1 ? "" : "s"} · not submitted yet` : "Report draft saved on this device"}</Text><Text style={{ color: "#9A5A0B", fontSize: 12, lineHeight: 18, marginTop: 5 }}>Queued items synchronise only when the backend confirms success.</Text></Card> : null}<View style={{ backgroundColor: colors.navy, borderRadius: 12, padding: 20, marginBottom: 18 }}><Text style={{ color: colors.aqua, fontSize: 11, fontWeight: "700", letterSpacing: 1.5 }}>{engineering ? "FIELD OPERATIONS" : "COMMUNITY REPORTING"}</Text><Text style={{ color: colors.white, fontSize: 25, lineHeight: 32, fontWeight: "800", marginTop: 10 }}>{engineering ? "Turn assigned inspections into clear findings." : "See a drainage problem? Report it safely."}</Text><View style={{ marginTop: 20 }}><PrimaryButton title={engineering ? "View assigned inspections" : "Report a problem"} onPress={() => router.push(engineering ? "/(tabs)/inspections" : "/(tabs)/report")} /></View></View>{!engineering ? <View style={{ flexDirection: "row", gap: 12, marginBottom: 18 }}><PrimaryButton title="My reports" variant="secondary" onPress={() => router.push("/(tabs)/reports")} /><PrimaryButton title="Explore map" variant="secondary" onPress={() => router.push("/(tabs)/map")} /></View> : null}<Text style={{ color: colors.navy, fontSize: 18, fontWeight: "800", marginBottom: 12 }}>{engineering ? "Recent assignments" : "Your recent reports"}</Text>{records.length ? records.map((record) => <Card key={record.id}><View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}><View style={{ flex: 1 }}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "700" }}>{record.reference_number ?? "Inspection"}</Text><Text style={{ color: colors.navy, fontSize: 15, fontWeight: "700", marginTop: 5 }}>{record.title ?? (engineering ? "Field inspection" : "Drainage observation")}</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 5 }}>{record.due_date ? `Due ${record.due_date}` : new Date(record.created_at).toLocaleDateString()}</Text></View><StatusPill status={record.status} /></View></Card>) : <Card><EmptyState title={engineering ? "No assignments yet" : "No reports yet"} message={engineering ? "Authorised assignments will appear here after an administrator creates them." : "Submit your first observation or log in on another device to see your reports."} /></Card>}</Screen>;
}
