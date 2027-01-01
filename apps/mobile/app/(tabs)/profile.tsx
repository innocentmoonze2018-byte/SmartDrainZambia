import { router } from "expo-router";
import { Text, View } from "react-native";
import { BrandHeader, Card, PrimaryButton, Screen } from "../../components/ui";
import { useAuth } from "../../components/auth-provider";
import { colors } from "../../lib/theme";

export default function ProfileScreen() {
  const { user, role, signOut } = useAuth();
  return <Screen><BrandHeader title="Profile" subtitle="Account, settings and support." /><Card><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "700", letterSpacing: 1 }}>SIGNED-IN ACCOUNT</Text><Text style={{ color: colors.navy, fontSize: 20, fontWeight: "800", marginTop: 8 }}>{user?.user_metadata.full_name || "SmartDrain member"}</Text><Text style={{ color: colors.slate, fontSize: 14, marginTop: 5 }}>{user?.email ?? "Not logged in"}</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 8, textTransform: "capitalize" }}>{role.replaceAll("_", " ")}</Text></Card><Card><Text style={{ color: colors.navy, fontSize: 16, fontWeight: "700" }}>Workspace</Text><View style={{ gap: 12, marginTop: 16 }}><PrimaryButton title="Settings" variant="secondary" onPress={() => router.push("/settings")} /><PrimaryButton title="Help & support" variant="secondary" onPress={() => router.push("/help")} /><PrimaryButton title="Notifications" variant="secondary" onPress={() => router.push("/notifications")} /></View></Card>{user ? <PrimaryButton title="Log out" variant="danger" onPress={async () => { await signOut(); router.replace("/"); }} /> : <PrimaryButton title="Log in" onPress={() => router.push("/login")} />}</Screen>;
}
