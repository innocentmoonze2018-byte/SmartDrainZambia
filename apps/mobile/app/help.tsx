import { Text, View } from "react-native";
import { BrandHeader, Card, Screen } from "../components/ui";
import { colors } from "../lib/theme";

export default function HelpScreen() {
  return <Screen><BrandHeader title="Help & support" subtitle="Safe reporting and offline guidance." /><Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>Before you submit</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 8 }}>Only report if it is safe. Do not enter traffic or standing water to take a photograph. For immediate danger, contact the appropriate local emergency channel.</Text></Card><Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>Offline drafts</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 8 }}>A draft or queued item is saved on this device only. It is not submitted until the backend returns a successful confirmation and reference number.</Text></Card><Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>Privacy</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 8 }}>Keep your private tracking link and access key safe. Public map data does not include reporter contact details.</Text></Card></Screen>;
}
