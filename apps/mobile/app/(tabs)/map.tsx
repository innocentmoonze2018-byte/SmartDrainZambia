import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { BrandHeader, Card, Screen } from "../../components/ui";
import { apiUrl } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type Incident = { id: string; reference_number: string; category: string; status: string; latitude: number; longitude: number };

const LUSAKA_REGION = { latitude: -15.3875, longitude: -28.2891, latitudeDelta: 0.5, longitudeDelta: 0.5 };

export default function MapScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  useEffect(() => {
    if (!apiUrl) return;
    fetch(`${apiUrl}/api/public/map`).then((response) => response.ok ? response.json() : { incidents: [] }).then((data) => setIncidents(data.incidents ?? [])).catch(() => setIncidents([]));
  }, []);
  return <Screen scroll={false}><View style={{ padding: 20, paddingBottom: 12 }}><BrandHeader title="Drainage map" subtitle="Approved public observations with source labels." /></View><View style={{ flex: 1, marginHorizontal: 20, overflow: "hidden", borderRadius: 10, borderWidth: 1, borderColor: colors.lightGrey }}><MapView style={{ flex: 1 }} initialRegion={LUSAKA_REGION}><Marker coordinate={{ latitude: LUSAKA_REGION.latitude, longitude: LUSAKA_REGION.longitude }} title="Lusaka, Zambia" description="SmartDrain pilot area" pinColor={colors.navy} />{incidents.map((incident) => <Marker key={incident.id} coordinate={{ latitude: incident.latitude, longitude: incident.longitude }} title={incident.reference_number} description={`${incident.category} · ${incident.status}`} pinColor={incident.status === "verified" ? colors.teal : colors.amber} />)}</MapView></View><Card style={{ margin: 20, marginBottom: 30 }}><Text style={{ color: colors.navy, fontSize: 15, fontWeight: "700" }}>{incidents.length} public incident{incidents.length === 1 ? "" : "s"}</Text><Text style={{ color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 6 }}>Map data © OpenStreetMap contributors. Private reporter information is not included.</Text></Card></Screen>;
}
