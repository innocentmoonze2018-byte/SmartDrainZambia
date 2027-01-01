import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../components/auth-provider";
import { supabase } from "../lib/supabase";
import { colors } from "../lib/theme";

type NotificationRow = { id: string; title: string; body: string; read_at: string | null; created_at: string };

export default function NotificationsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationRow[]>([]);
  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("notifications").select("id, title, body, read_at, created_at").eq("recipient_id", user.id).order("created_at", { ascending: false }).then(({ data }) => setItems((data ?? []) as NotificationRow[]));
  }, [user]);
  async function markRead(id: string) {
    if (!supabase) return;
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    setItems(items.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }
  return <Screen><BrandHeader title="Notifications" subtitle="Status and field updates for your account." />{items.length ? items.map((item) => <Card key={item.id} style={!item.read_at ? { borderColor: colors.teal } : undefined}><View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}><Text style={{ color: colors.navy, fontSize: 16, fontWeight: "700", flex: 1 }}>{item.title}</Text>{!item.read_at ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal }} /> : null}</View><Text style={{ color: colors.slate, fontSize: 13, lineHeight: 20, marginTop: 7 }}>{item.body}</Text><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}><Text style={{ color: colors.slate, fontSize: 11 }}>{new Date(item.created_at).toLocaleString()}</Text>{!item.read_at ? <PrimaryButton title="Mark read" variant="secondary" onPress={() => void markRead(item.id)} /> : null}</View></Card>) : <Card><EmptyState title="No notifications" message="Status and inspection updates will appear here." /></Card>}</Screen>;
}
