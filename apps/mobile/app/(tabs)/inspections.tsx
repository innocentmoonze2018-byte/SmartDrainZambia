import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen, StatusPill } from "../../components/ui";
import { useAuth } from "../../components/auth-provider";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type Inspection = { id: string; status: string; due_date: string | null; created_at: string; reports: { reference_number: string } | Array<{ reference_number: string }> | null };

export default function InspectionsScreen() {
  const { user, role } = useAuth();
  const [items, setItems] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const engineering = ["field_inspector", "engineering_reviewer", "organisation_administrator", "system_administrator"].includes(role);
  useEffect(() => {
    if (!supabase || !user || !engineering) { setLoading(false); return; }
    Promise.resolve(supabase.from("inspections").select("id, status, due_date, created_at, reports(reference_number)").eq("inspector_id", user.id).order("created_at", { ascending: false })).then(({ data }) => { setItems((data ?? []) as unknown as Inspection[]); setLoading(false); }).catch(() => setLoading(false));
  }, [user, engineering]);
  if (!user) return <Screen><BrandHeader title="Inspections" /><EmptyState title="Log in required" message="Authorised field inspections are private to assigned inspectors." /><PrimaryButton title="Log in" onPress={() => router.push("/login")} /></Screen>;
  if (!engineering) return <Screen><BrandHeader title="Inspections" /><Card><EmptyState title="Engineering access required" message="Your community account does not include field inspection assignments." /></Card></Screen>;
  return <Screen><BrandHeader title="Assigned inspections" subtitle="Field checklists, findings and recommendations." />{loading ? <Text style={{ color: colors.slate }}>Loading assignments…</Text> : items.length ? items.map((item) => { const report = Array.isArray(item.reports) ? item.reports[0] : item.reports; return <Card key={item.id}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "700" }}>{report?.reference_number ?? "Inspection"}</Text><Text style={{ color: colors.navy, fontSize: 18, fontWeight: "800", marginTop: 6 }}>Field inspection</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 6 }}>{item.due_date ? `Due ${item.due_date}` : `Created ${new Date(item.created_at).toLocaleDateString()}`}</Text><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}><StatusPill status={item.status} /><PrimaryButton title="Open checklist" variant="secondary" onPress={() => router.push(`/engineering/inspection/${item.id}`)} /></View></Card>; }) : <Card><EmptyState title="No assigned inspections" message="New assignments from an authorised organisation will appear here." /></Card>}</Screen>;
}
