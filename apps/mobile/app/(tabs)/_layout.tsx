import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../components/auth-provider";
import { colors } from "../../lib/theme";

export default function TabsLayout() {
  const { role } = useAuth();
  const engineering = ["field_inspector", "engineering_reviewer", "organisation_administrator", "system_administrator"].includes(role);
  const hidden = { tabBarButton: () => null };
  const iconColor = (color: unknown) => (color ?? colors.slate) as string;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.teal, tabBarInactiveTintColor: colors.slate, tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.lightGrey, height: 64, paddingBottom: 8, paddingTop: 6 }, tabBarLabelStyle: { fontSize: 10, fontWeight: "700" } }}>
    <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={iconColor(color)} size={size} /> }} />
    <Tabs.Screen name="report" options={{ title: "Report", tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" color={iconColor(color)} size={size} />, ...(!engineering ? {} : hidden) }} />
    <Tabs.Screen name="map" options={{ title: "Map", tabBarIcon: ({ color, size }) => <Ionicons name="map-outline" color={iconColor(color)} size={size} /> }} />
    <Tabs.Screen name="reports" options={{ title: "My reports", tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" color={iconColor(color)} size={size} />, ...(!engineering ? {} : hidden) }} />
    <Tabs.Screen name="inspections" options={{ title: "Inspections", tabBarIcon: ({ color, size }) => <Ionicons name="clipboard-outline" color={iconColor(color)} size={size} />, ...(engineering ? {} : hidden) }} />
    <Tabs.Screen name="notifications" options={{ title: "Alerts", tabBarIcon: ({ color, size }) => <Ionicons name="notifications-outline" color={iconColor(color)} size={size} />, ...(engineering ? {} : hidden) }} />
    <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={iconColor(color)} size={size} /> }} />
  </Tabs>;
}
