import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { PrimaryButton, Screen } from "../components/ui";
import { colors } from "../lib/theme";

const slides = [
  { eyebrow: "01 · REPORT", title: "Make the problem visible.", body: "Choose a drainage category, add a description and attach photographs when it is safe." },
  { eyebrow: "02 · LOCATE", title: "Give every observation a place.", body: "Capture GPS with permission or select the exact point manually on the map." },
  { eyebrow: "03 · MONITOR", title: "Follow the record to action.", body: "Keep your private reference and track authorised review without exposing personal details." },
];

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  return <Screen><View style={{ flex: 1, justifyContent: "center", minHeight: 560 }}><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 2 }}>{slide.eyebrow}</Text><Text style={{ color: colors.navy, fontSize: 34, lineHeight: 42, fontWeight: "800", letterSpacing: -1, marginTop: 18 }}>{slide.title}</Text><Text style={{ color: colors.slate, fontSize: 16, lineHeight: 25, marginTop: 18 }}>{slide.body}</Text><View style={{ flexDirection: "row", gap: 8, marginTop: 32 }}>{slides.map((_, itemIndex) => <View key={itemIndex} style={{ width: itemIndex === index ? 28 : 8, height: 8, borderRadius: 5, backgroundColor: itemIndex === index ? colors.teal : colors.lightGrey }} />)}</View><View style={{ gap: 12, marginTop: 36 }}><PrimaryButton title={index === slides.length - 1 ? "Create your account" : "Continue"} onPress={() => index === slides.length - 1 ? router.replace("/register") : setIndex(index + 1)} />{index > 0 ? <PrimaryButton title="Back" variant="secondary" onPress={() => setIndex(index - 1)} /> : null}<PrimaryButton title="Skip for now" variant="secondary" onPress={() => router.replace("/login")} /></View></View></Screen>;
}
