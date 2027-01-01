import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { BrandHeader, Card, EmptyState, PrimaryButton, Screen, StatusPill } from "../../components/ui";
import { apiUrl } from "../../lib/supabase";
import { colors } from "../../lib/theme";

type Incident = {
  id: string;
  reference_number: string;
  category: string;
  status: string;
  latitude: number;
  longitude: number;
  verification?: string;
  locationSource?: "exact" | "approximate";
};
type MapResponse = { incidents?: Incident[]; unavailable?: boolean; error?: string };

const LUSAKA_REGION = { latitude: -15.3875, longitude: 28.2891, latitudeDelta: 0.5, longitudeDelta: 0.5 };

export default function MapScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      setSelectedId(null);
      if (!apiUrl) {
        setError("The map service is not configured.");
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(`${apiUrl}/api/public/map`, { cache: "no-store" });
        const data = await response.json().catch(() => ({})) as MapResponse;
        if (!response.ok || data.unavailable) throw new Error(data.error || "Public map records are temporarily unavailable.");
        if (!cancelled) {
          setIncidents((data.incidents ?? []).filter((incident) => Number.isFinite(incident.latitude) && Number.isFinite(incident.longitude) && Math.abs(incident.latitude) <= 90 && Math.abs(incident.longitude) <= 180));
        }
      } catch (loadError) {
        if (!cancelled) {
          setIncidents([]);
          setError(loadError instanceof Error ? loadError.message : "Public map records are temporarily unavailable.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const categories = useMemo(() => Array.from(new Set(incidents.map((incident) => incident.category))).sort(), [incidents]);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return incidents.filter((incident) => {
      const matchesQuery = !search || `${incident.reference_number} ${incident.category}`.toLowerCase().includes(search);
      return matchesQuery && (category === "all" || incident.category === category);
    });
  }, [incidents, query, category]);
  const selectedIncident = filtered.find((incident) => incident.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedIncident || !mapRef.current) return;
    mapRef.current.animateToRegion({
      latitude: selectedIncident.latitude,
      longitude: selectedIncident.longitude,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    }, 0);
  }, [selectedIncident]);

  return (
    <Screen>
      <BrandHeader title="Drainage map" subtitle="Administrator-approved public observations with source labels." />

      <Card>
        <Text style={styles.label}>Find a public record</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Reference or category"
          accessibilityLabel="Search public map records"
          autoCapitalize="none"
          style={styles.searchInput}
          placeholderTextColor="#82939E"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} style={styles.chipScroll}>
          <CategoryChip label="All categories" active={category === "all"} onPress={() => setCategory("all")} />
          {categories.map((item) => <CategoryChip key={item} label={formatCategory(item)} active={category === item} onPress={() => setCategory(item)} />)}
        </ScrollView>
      </Card>

      {loading ? <View style={styles.loading}><ActivityIndicator color={colors.teal} /><Text style={styles.muted}>Loading public records…</Text></View> : null}
      {error ? <Card style={styles.errorCard}><Text style={styles.errorText}>{error} The base map remains available, but records cannot be confirmed.</Text><View style={styles.retry}><PrimaryButton title="Try again" variant="secondary" onPress={() => setReloadKey((key) => key + 1)} /></View></Card> : null}

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={LUSAKA_REGION}
          accessibilityLabel="Approved public drainage incidents map"
        >
          <Marker coordinate={{ latitude: LUSAKA_REGION.latitude, longitude: LUSAKA_REGION.longitude }} title="Lusaka, Zambia" description="Map centre, not an incident record" pinColor={colors.navy} />
          {filtered.map((incident) => (
            <Marker
              key={incident.id}
              coordinate={{ latitude: incident.latitude, longitude: incident.longitude }}
              title={incident.reference_number}
              description={`${formatCategory(incident.category)} · ${incident.status.replaceAll("_", " ")} · ${incident.verification ?? "reported"}`}
              pinColor={selectedId === incident.id ? colors.amber : incident.status === "verified" ? colors.teal : colors.amber}
              onPress={() => setSelectedId(incident.id)}
            />
          ))}
        </MapView>
      </View>
      <Text style={styles.mapHint}>Select a marker or a record below. The Lusaka marker is a map reference, not an incident.</Text>

      <View style={styles.resultsHeader}>
        <Text style={styles.resultsTitle}>Approved public records</Text>
        <Text style={styles.count}>{filtered.length} shown</Text>
      </View>

      {selectedIncident ? (
        <Card style={styles.selectedCard}>
          <View style={styles.selectedHeader}><Text style={styles.reference}>{selectedIncident.reference_number}</Text><Pressable accessibilityRole="button" accessibilityLabel="Close selected record" onPress={() => setSelectedId(null)} style={styles.closeButton}><Text style={styles.closeText}>Close</Text></Pressable></View>
          <Text style={styles.recordTitle}>{formatCategory(selectedIncident.category)}</Text>
          <View style={styles.statusRow}><StatusPill status={selectedIncident.status} /><Text style={styles.muted}>{selectedIncident.verification ?? "reported"}</Text></View>
          <Text style={styles.detailText}>Location precision: {selectedIncident.locationSource === "approximate" ? "approximate public point" : "exact reported point"}</Text>
          <Text style={styles.coordinates}>{selectedIncident.latitude.toFixed(5)}, {selectedIncident.longitude.toFixed(5)}</Text>
        </Card>
      ) : null}

      {!loading && !error && filtered.length === 0 ? <Card><EmptyState title={incidents.length ? "No matching records" : "No public incidents yet"} message={incidents.length ? "Try a different search or category." : "Approved public observations will appear here. Private reporter information is never included."} /></Card> : null}

      <View style={styles.recordList}>
        {filtered.map((incident) => (
          <Pressable
            key={incident.id}
            accessibilityRole="button"
            accessibilityState={{ selected: selectedId === incident.id }}
            accessibilityLabel={`View ${incident.reference_number}`}
            onPress={() => setSelectedId(incident.id)}
            style={[styles.recordCard, selectedId === incident.id && styles.recordCardSelected]}
          >
            <View style={styles.recordTop}><Text style={styles.reference}>{incident.reference_number}</Text><StatusPill status={incident.status} /></View>
            <Text style={styles.recordTitle}>{formatCategory(incident.category)}</Text>
            <Text style={styles.detailText}>{incident.verification ?? "reported"} · {incident.locationSource === "approximate" ? "approximate public point" : "exact reported point"}</Text>
          </Pressable>
        ))}
      </View>

      <Card style={styles.attributionCard}>
        <Text style={styles.attributionTitle}>{filtered.length} approved public incident{filtered.length === 1 ? "" : "s"}</Text>
        <Text style={styles.attributionText}>Map data © OpenStreetMap contributors. Private reporter information and unapproved report points are not included.</Text>
      </Card>
    </Screen>
  );
}

function CategoryChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.chip, active && styles.chipActive]}><Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text></Pressable>;
}

function formatCategory(category: string) {
  return category.replaceAll("-", " ");
}

const styles = StyleSheet.create({
  label: { color: colors.navy, fontSize: 13, fontWeight: "800", marginBottom: 8 },
  searchInput: { minHeight: 46, borderWidth: 1, borderColor: colors.lightGrey, borderRadius: 8, backgroundColor: colors.white, color: colors.navy, paddingHorizontal: 13, fontSize: 14 },
  chipScroll: { marginTop: 12, marginHorizontal: -4 },
  chipRow: { gap: 8, paddingHorizontal: 4 },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: colors.lightGrey, borderRadius: 20, paddingHorizontal: 13, backgroundColor: colors.white },
  chipActive: { backgroundColor: "#E3F3F3", borderColor: colors.teal },
  chipText: { color: colors.slate, fontSize: 12, fontWeight: "700", textTransform: "capitalize" },
  chipTextActive: { color: colors.teal },
  loading: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14, paddingHorizontal: 4 },
  muted: { color: colors.slate, fontSize: 12, lineHeight: 18 },
  errorCard: { backgroundColor: "#FFF0EE", borderColor: "#EFC4BF" },
  errorText: { color: colors.red, fontSize: 13, lineHeight: 20 },
  retry: { marginTop: 14, alignItems: "flex-start" },
  mapContainer: { height: 360, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.lightGrey, backgroundColor: colors.offWhite },
  map: { flex: 1 },
  mapHint: { color: colors.slate, fontSize: 11, lineHeight: 17, marginTop: 8, marginBottom: 20 },
  resultsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 },
  resultsTitle: { color: colors.navy, fontSize: 16, fontWeight: "800" },
  count: { color: colors.teal, fontSize: 12, fontWeight: "700" },
  selectedCard: { backgroundColor: "#F0F8F8", borderColor: colors.teal },
  selectedHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  reference: { color: colors.teal, fontSize: 12, fontWeight: "800", flexShrink: 1 },
  closeButton: { minHeight: 40, justifyContent: "center", paddingHorizontal: 8 },
  closeText: { color: colors.slate, fontSize: 12, fontWeight: "700" },
  recordTitle: { color: colors.navy, fontSize: 16, fontWeight: "800", marginTop: 7, textTransform: "capitalize" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  detailText: { color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 8 },
  coordinates: { color: colors.navy, fontSize: 12, fontWeight: "700", marginTop: 8 },
  recordList: { gap: 10 },
  recordCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.lightGrey, borderRadius: 10, padding: 15 },
  recordCardSelected: { borderColor: colors.teal, backgroundColor: "#F0F8F8" },
  recordTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  attributionCard: { marginTop: 18, marginBottom: 30 },
  attributionTitle: { color: colors.navy, fontSize: 15, fontWeight: "800" },
  attributionText: { color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 6 },
});
