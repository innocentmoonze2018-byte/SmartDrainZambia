import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../lib/theme";

export function Screen({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> }) {
  return <SafeAreaView style={[styles.screen, style]} edges={["top", "left", "right"]}>{scroll ? <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={styles.flex}>{children}</View>}</SafeAreaView>;
}

export function BrandHeader({ title, subtitle }: { title?: string; subtitle?: string }) {
  return <View style={styles.brandHeader}><View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View><View><Text style={styles.brandName}>SmartDrain</Text><Text style={styles.brandCountry}>ZAMBIA</Text></View><View style={styles.headerSpacer} />{title ? <Text style={styles.headerTitle}>{title}</Text> : null}{subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({ title, onPress, disabled = false, loading = false, variant = "primary" }: { title: string; onPress: () => void; disabled?: boolean; loading?: boolean; variant?: "primary" | "secondary" | "danger" }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || loading} style={({ pressed }) => [styles.button, variant === "secondary" && styles.secondaryButton, variant === "danger" && styles.dangerButton, (disabled || loading) && styles.disabled, pressed && styles.pressed]}><>{loading ? <ActivityIndicator color={variant === "secondary" ? colors.teal : colors.white} /> : <Text style={[styles.buttonText, variant === "secondary" && styles.secondaryButtonText]}>{title}</Text>}</></Pressable>;
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.fieldWrapper}><Text style={styles.label}>{label}</Text><TextInput placeholderTextColor="#82939E" style={[styles.input, style]} {...props} accessibilityLabel={props.accessibilityLabel ?? label} /></View>;
}

export function StatusPill({ status }: { status: string }) {
  const resolved = status === "resolved" || status === "verified";
  return <View style={[styles.pill, resolved && styles.pillGreen]}><Text style={[styles.pillText, resolved && styles.pillTextGreen]}>{status.replaceAll("_", " ")}</Text></View>;
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return <View style={styles.empty}><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyMessage}>{message}</Text></View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.offWhite },
  scrollContent: { padding: 20, paddingBottom: 40 },
  brandHeader: { flexDirection: "row", alignItems: "center", marginBottom: 24, flexWrap: "wrap" },
  brandMark: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center", marginRight: 10 },
  brandMarkText: { color: colors.white, fontSize: 22, fontWeight: "800" },
  brandName: { color: colors.navy, fontSize: 19, fontWeight: "800", letterSpacing: -0.5 },
  brandCountry: { color: colors.teal, fontSize: 9, fontWeight: "700", letterSpacing: 2, marginTop: 2 },
  headerSpacer: { flex: 1 },
  headerTitle: { color: colors.navy, fontSize: 22, fontWeight: "800", width: "100%", marginTop: 20 },
  headerSubtitle: { color: colors.slate, fontSize: 14, lineHeight: 21, width: "100%", marginTop: 6 },
  card: { backgroundColor: colors.white, borderColor: colors.lightGrey, borderWidth: 1, borderRadius: 10, padding: 16, marginBottom: 14 },
  button: { minHeight: 46, borderRadius: 7, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, paddingVertical: 12 },
  secondaryButton: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.teal },
  dangerButton: { backgroundColor: colors.red },
  buttonText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  secondaryButtonText: { color: colors.teal },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.8 },
  fieldWrapper: { marginBottom: 15 },
  label: { color: colors.navy, fontSize: 13, fontWeight: "700", marginBottom: 7 },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.lightGrey, borderRadius: 7, backgroundColor: colors.white, color: colors.navy, paddingHorizontal: 13, paddingVertical: 11, fontSize: 14 },
  pill: { alignSelf: "flex-start", borderRadius: 20, backgroundColor: "#EDF1F3", paddingHorizontal: 10, paddingVertical: 5 },
  pillGreen: { backgroundColor: "#E8F5ED" },
  pillText: { color: colors.slate, fontSize: 11, fontWeight: "700", textTransform: "capitalize" },
  pillTextGreen: { color: colors.green },
  empty: { alignItems: "center", paddingVertical: 36, paddingHorizontal: 16 },
  emptyTitle: { color: colors.navy, fontSize: 17, fontWeight: "700", textAlign: "center" },
  emptyMessage: { color: colors.slate, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 8 },
});
