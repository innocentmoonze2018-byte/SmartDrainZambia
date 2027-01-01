import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as ImagePicker from "expo-image-picker";
import NetInfo from "@react-native-community/netinfo";
import { BrandHeader, Card, Field, PrimaryButton, Screen, StatusPill } from "../../../components/ui";
import { useAuth } from "../../../components/auth-provider";
import { clearInspectionDraft, getInspectionDraft, getQueuedInspections, queueInspection, removeQueuedInspection, saveInspectionDraft, updateQueuedInspection, type InspectionDraft } from "../../../lib/offline";
import { InspectionSyncError, submitInspection } from "../../../lib/inspection-sync";
import { apiUrl, supabase } from "../../../lib/supabase";
import { colors } from "../../../lib/theme";

const emptyDraft = (inspectionId: string): InspectionDraft => ({ inspectionId, conditionRating: 0, defectClassification: "", fieldNotes: "", recommendations: "", photoUris: [] });

type InspectionRecord = { id: string; status: string; report_id: string; reports: { reference_number: string; location: { coordinates: [number, number] } } | Array<{ reference_number: string; location: { coordinates: [number, number] } }> | null };

export default function InspectionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [record, setRecord] = useState<InspectionRecord | null>(null);
  const [draft, setDraft] = useState<InspectionDraft>(emptyDraft(id ?? ""));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!id) return;
    void getInspectionDraft(id).then((saved) => { setDraft(saved ? { ...emptyDraft(id), ...saved } : emptyDraft(id)); setLoaded(true); });
    if (supabase && user) supabase.from("inspections").select("id, status, report_id, reports(reference_number, location)").eq("id", id).maybeSingle().then(({ data }) => setRecord(data as unknown as InspectionRecord | null));
    const unsubscribe = NetInfo.addEventListener((state) => { setOnline(state.isConnected !== false); if (state.isConnected) void syncQueue(); });
    void syncQueue();
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user]);
  useEffect(() => { if (loaded && id) void saveInspectionDraft(draft); }, [draft, loaded, id]);

  function update(patch: Partial<InspectionDraft>) { setDraft((current) => ({ ...current, ...patch })); setError(""); setNotice(""); }

  async function syncQueue() {
    if (syncing || !apiUrl) return;
    setSyncing(true);
    try {
      const queue = await getQueuedInspections();
      for (const item of queue) {
        try {
          await submitInspection(item.payload);
          await removeQueuedInspection(item.id);
          await clearInspectionDraft(item.payload.inspectionId);
          setNotice("A queued inspection was synchronised and confirmed.");
        } catch (syncError) {
          await updateQueuedInspection(item.id, { attempts: item.attempts + 1, lastError: syncError instanceof Error ? syncError.message : "Synchronisation failed" });
        }
      }
    } finally { setSyncing(false); }
  }

  async function addPhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) throw new Error("Camera permission is required.");
      const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (!result.canceled) update({ photoUris: [...draft.photoUris, ...result.assets.map((asset) => asset.uri)].slice(0, 10) });
    } catch (photoError) { setError(photoError instanceof Error ? photoError.message : "Could not add a photograph."); }
  }

  async function submit() {
    setError(""); setNotice("");
    if (!draft.conditionRating) return setError("Select a condition rating from 1 to 5.");
    if (draft.fieldNotes.trim().length < 3) return setError("Add field notes before submitting.");
    if (!apiUrl) return setError("The mobile API URL is not configured. Your inspection draft is safe on this device.");
    setSaving(true);
    try {
      await submitInspection(draft);
      await clearInspectionDraft(draft.inspectionId);
      setConfirmed(true);
      setRecord((current) => current ? { ...current, status: "completed" } : current);
    } catch (submitError) {
      if (submitError instanceof InspectionSyncError && submitError.status === 0) {
        await queueInspection(draft);
        setNotice("Inspection queued on this device. It has not been submitted yet.");
      } else setError(submitError instanceof Error ? submitError.message : "The inspection could not be submitted.");
    } finally { setSaving(false); }
  }

  const report = record ? Array.isArray(record.reports) ? record.reports[0] : record.reports : null;
  const coordinates = report?.location?.coordinates;
  if (confirmed) return <Screen><BrandHeader title="Inspection confirmed" /><Card style={{ backgroundColor: "#E8F5ED", borderColor: "#B9DFCA" }}><Text style={{ color: colors.green, fontSize: 12, fontWeight: "800" }}>BACKEND CONFIRMATION RECEIVED</Text><Text style={{ color: colors.navy, fontSize: 25, fontWeight: "800", marginTop: 12 }}>Inspection submitted.</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 22, marginTop: 10 }}>The findings and inspection status were saved successfully.</Text><View style={{ marginTop: 20 }}><PrimaryButton title="Back to assignments" variant="secondary" onPress={() => router.push("/(tabs)/inspections")} /></View></Card></Screen>;

  return <Screen><BrandHeader title={report?.reference_number ?? "Inspection"} subtitle="Field checklist and technical findings." />{record ? <Card><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>Assignment</Text><StatusPill status={record.status} /></View>{coordinates ? <><MapView style={{ height: 180, borderRadius: 8, marginTop: 14 }} initialRegion={{ latitude: coordinates[1], longitude: coordinates[0], latitudeDelta: 0.01, longitudeDelta: 0.01 }}><Marker coordinate={{ latitude: coordinates[1], longitude: coordinates[0] }} /></MapView><View style={{ marginTop: 12 }}><PrimaryButton title="Open GPS navigation" variant="secondary" onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${coordinates[1]},${coordinates[0]}`)} /></View></> : <Text style={{ color: colors.slate, fontSize: 12, marginTop: 10 }}>No asset coordinates are available for this assignment.</Text>}</Card> : null}{error ? <Text style={{ color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 12 }}>{error}</Text> : null}{notice ? <Text style={{ color: colors.teal, fontSize: 13, lineHeight: 20, marginBottom: 12 }}>{notice}</Text> : null}{!online ? <Text style={{ color: "#9A5A0B", fontSize: 13, marginBottom: 12 }}>Offline: this inspection is a local draft, not a submission.</Text> : null}<Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>Inspection checklist</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 6, marginBottom: 12 }}>Condition rating · 1 (poor) to 5 (good)</Text><View style={{ flexDirection: "row", gap: 8 }}>{[1, 2, 3, 4, 5].map((rating) => <Pressable key={rating} onPress={() => update({ conditionRating: rating })} style={{ flex: 1, alignItems: "center", borderWidth: 1, borderColor: draft.conditionRating === rating ? colors.teal : colors.lightGrey, backgroundColor: draft.conditionRating === rating ? "#E3F3F3" : colors.white, borderRadius: 7, paddingVertical: 10 }}><Text style={{ color: draft.conditionRating === rating ? colors.teal : colors.navy, fontSize: 16, fontWeight: "800" }}>{rating}</Text></Pressable>)}</View><View style={{ marginTop: 18 }}><Field label="Defect classification" value={draft.defectClassification} onChangeText={(defectClassification) => update({ defectClassification })} placeholder="e.g. blockage, structural defect" /></View><Field label="Field notes" value={draft.fieldNotes} onChangeText={(fieldNotes) => update({ fieldNotes })} multiline numberOfLines={5} style={{ minHeight: 110, textAlignVertical: "top" }} /><Field label="Recommendations" value={draft.recommendations} onChangeText={(recommendations) => update({ recommendations })} multiline numberOfLines={4} style={{ minHeight: 90, textAlignVertical: "top" }} /><PrimaryButton title="Capture inspection photograph" variant="secondary" onPress={() => void addPhoto()} />{draft.photoUris.length ? <Text style={{ color: colors.slate, fontSize: 12, marginTop: 10 }}>{draft.photoUris.length} local photo{draft.photoUris.length === 1 ? "" : "s"} ready to upload</Text> : null}</Card><PrimaryButton title={saving ? "Submitting…" : online ? "Submit inspection" : "Save draft / queue when online"} onPress={() => void submit()} loading={saving} /><Text style={{ color: colors.slate, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 12 }}>Offline drafts and queued inspections are never represented as submitted.</Text></Screen>;
}
