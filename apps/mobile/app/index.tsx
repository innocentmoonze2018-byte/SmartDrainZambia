import { router } from "expo-router";
import { Text, View } from "react-native";
import { BrandHeader, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../components/auth-provider";
import { colors } from "../lib/theme";

export default function SplashScreen() {
  const { user, loading } = useAuth();
  return <Screen><View style={{ flex: 1, justifyContent: "center", minHeight: 560 }}><BrandHeader /><View style={{ backgroundColor: colors.navy, borderRadius: 14, padding: 26, marginTop: 30 }}><Text style={{ color: colors.aqua, fontSize: 11, fontWeight: "700", letterSpacing: 2 }}>SMARTER DRAINAGE. SAFER COMMUNITIES.</Text><Text style={{ color: colors.white, fontSize: 34, lineHeight: 41, fontWeight: "800", letterSpacing: -1, marginTop: 18 }}>Resilient cities start with a visible problem.</Text><Text style={{ color: "#C4D2D9", fontSize: 15, lineHeight: 23, marginTop: 16 }}>Report, locate and monitor drainage observations across Lusaka and beyond.</Text></View><View style={{ marginTop: 28, gap: 12 }}><PrimaryButton title={user ? "Continue to SmartDrain" : "Get started"} onPress={() => router.replace(user ? "/(tabs)" : "/onboarding")} loading={loading} /><PrimaryButton title="I already have an account" variant="secondary" onPress={() => router.push("/login")} /></View><Text style={{ color: colors.slate, fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 24 }}>Independent infrastructure intelligence for Zambia.</Text></View></Screen>;
}
