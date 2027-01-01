import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import NetInfo from "@react-native-community/netinfo";
import { BrandHeader, Card, Field, PrimaryButton, Screen } from "../../components/ui";
import { categories, colors } from "../../lib/theme";
import { clearReportDraft, getQueuedReports, getReportDraft, queueReport, removeQueuedReport, saveReportDraft, updateQueuedReport, type ReportDraft } from "../../lib/offline";
import { ReportSyncError, submitReport, type ReportConfirmation } from "../../lib/report-sync";
import { apiUrl } from "../../lib/supabase";
import { notifyReportSaved } from "../../lib/notifications";

const emptyDraft: ReportDraft = { category: "", description: "", latitude: null, longitude: null, locationSource: "manual", contactName: "", contactEmail: "", contactPhone: "", photos: [] };

export default function ReportScreen() {
  const [draft, setDraft] = useState<ReportDraft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [confirmation, setConfirmation] = useState<ReportConfirmation | null>(null);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    void getReportDraft().then((saved) => { if (saved) setDraft({ ...emptyDraft, ...saved }); setLoaded(true); });
    const unsubscribe = NetInfo.addEventListener((state) => { setOnline(state.isConnected !== false); if (state.isConnected) void syncQueue(); });
    void syncQueue();
    return unsubscribe;
    // Queue synchronisation is intentionally independent of form edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (loaded) void saveReportDraft(draft); }, [draft, loaded]);

  function update(patch: Partial<ReportDraft>) { setDraft((current) => ({ ...current, ...patch })); setError(""); setNotice(""); }

  async function syncQueue() {
    if (syncing || !apiUrl) return;
    setSyncing(true);
    try {
      const queue = await getQueuedReports();
      for (const item of queue) {
        try {
          const confirmation = await submitReport(item.payload);
          await removeQueuedReport(item.id);
          await notifyReportSaved(confirmation.referenceNumber);
          setNotice(`${confirmation.referenceNumber} was synchronised and confirmed.`);
        } catch (syncError) {
          await updateQueuedReport(item.id, { attempts: item.attempts + 1, lastError: syncError instanceof Error ? syncError.message : "Synchronisation failed" });
        }
      }
    } finally { setSyncing(false); }
  }

  async function captureGps() {
    setError(""); setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error("Location permission was not granted. Select the point on the map instead.");
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      update({ latitude: position.coords.latitude, longitude: position.coords.longitude, locationSource: "gps", accuracy: position.coords.accuracy ?? undefined });
    } catch (locationError) { setError(locationError instanceof Error ? locationError.message : "Could not capture GPS."); }
    finally { setLocating(false); }
  }

  async function pickPhotos(camera: boolean) {
    setError("");
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) throw new Error("Camera permission is required to take a photograph.");
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) throw new Error("Photo library permission is required to choose photographs.");
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: false })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7, allowsMultipleSelection: true, selectionLimit: Math.max(1, 5 - draft.photos.length) });
      if (!result.canceled) update({ photos: [...draft.photos, ...result.assets.map((asset) => asset.uri)].slice(0, 5) });
    } catch (photoError) { setError(photoError instanceof Error ? photoError.message : "Could not add photographs."); }
  }

  async function submit() {
    setError(""); setNotice("");
    if (!draft.category) return setError("Choose an incident category.");
    if (draft.description.trim().length < 10) return setError("Describe the problem in at least 10 characters.");
    if (draft.latitude === null || draft.longitude === null) return setError("Capture GPS or select a location on the map.");
    if (!apiUrl) return setError("The mobile API URL is not configured. Your draft is safe on this device.");
    setSaving(true);
    try {
      const result = await submitReport(draft);
      await clearReportDraft();
      setDraft(emptyDraft);
      setConfirmation(result);
      await notifyReportSaved(result.referenceNumber);
    } catch (submitError) {
      if (submitError instanceof ReportSyncError && submitError.status === 0) {
        await queueReport(draft);
        setNotice("Network unavailable. This report is queued on this device and has not been submitted.");
      } else {
        setError(submitError instanceof Error ? submitError.message : "The report could not be saved.");
      }
    } finally { setSaving(false); }
  }

  if (confirmation) return <Screen><BrandHeader title="Report confirmed" /><Card style={{ backgroundColor: "#E8F5ED", borderColor: "#B9DFCA" }}><Text style={{ color: colors.green, fontSize: 12, fontWeight: "800", letterSpacing: 1 }}>BACKEND CONFIRMATION RECEIVED</Text><Text style={{ color: colors.navy, fontSize: 26, fontWeight: "800", marginTop: 12 }}>Your report has been submitted.</Text><Text style={{ color: colors.slate, fontSize: 14, lineHeight: 21, marginTop: 10 }}>Save the reference and private tracking link.</Text><View style={{ backgroundColor: colors.white, borderRadius: 8, padding: 16, marginTop: 20 }}><Text style={{ color: colors.slate, fontSize: 11, fontWeight: "700" }}>REFERENCE NUMBER</Text><Text style={{ color: colors.navy, fontSize: 22, fontWeight: "800", marginTop: 6 }}>{confirmation.referenceNumber}</Text></View><View style={{ gap: 12, marginTop: 20 }}><PrimaryButton title="Open private tracking link" onPress={() => { if (apiUrl) void Linking.openURL(`${apiUrl}${confirmation.trackingUrl}`); }} /><PrimaryButton title="Back to home" variant="secondary" onPress={() => setConfirmation(null)} /></View></Card><Text style={{ color: colors.slate, fontSize: 12, lineHeight: 18 }}>A community submission is an observation, not a verified engineering assessment.</Text></Screen>;

  return <Screen><BrandHeader title="Report a problem" subtitle="Describe, locate and safely document a drainage observation." />{!online ? <Card style={{ backgroundColor: "#FFF3E3", borderColor: "#F3D3A5" }}><Text style={{ color: "#9A5A0B", fontSize: 13, fontWeight: "700" }}>You are offline. Drafts and queued items are not submitted.</Text></Card> : null}{error ? <Text style={{ color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{error}</Text> : null}{notice ? <Text style={{ color: colors.teal, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{notice}</Text> : null}<Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>1 · What is the problem?</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 5, marginBottom: 14 }}>Choose the closest category.</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{categories.map((category) => <Pressable key={category.slug} onPress={() => update({ category: category.slug })} style={{ borderWidth: 1, borderColor: draft.category === category.slug ? colors.teal : colors.lightGrey, backgroundColor: draft.category === category.slug ? "#E3F3F3" : colors.white, borderRadius: 7, paddingHorizontal: 11, paddingVertical: 9 }}><Text style={{ color: draft.category === category.slug ? colors.teal : colors.navy, fontSize: 12, fontWeight: "700" }}>{category.name}</Text></Pressable>)}</View><View style={{ marginTop: 18 }}><Field label="Description" value={draft.description} onChangeText={(description) => update({ description })} multiline numberOfLines={5} placeholder="What did you observe?" style={{ minHeight: 110, textAlignVertical: "top" }} /></View><View style={{ flexDirection: "row", gap: 10 }}><View style={{ flex: 1 }}><PrimaryButton title="Take photo" variant="secondary" onPress={() => void pickPhotos(true)} /></View><View style={{ flex: 1 }}><PrimaryButton title="Choose photos" variant="secondary" onPress={() => void pickPhotos(false)} /></View></View>{draft.photos.length ? <Text style={{ color: colors.slate, fontSize: 12, marginTop: 10 }}>{draft.photos.length} local photo{draft.photos.length === 1 ? "" : "s"} ready to upload</Text> : null}</Card><Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>2 · Where is it?</Text><View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}><View style={{ flex: 1 }}><PrimaryButton title={locating ? "Capturing…" : "Use GPS"} onPress={() => void captureGps()} disabled={locating} /></View><View style={{ flex: 1 }}><PrimaryButton title="Manual coordinates" variant="secondary" onPress={() => update({ locationSource: "manual" })} /></View></View><View style={{ height: 240, borderRadius: 8, overflow: "hidden", marginTop: 14, borderWidth: 1, borderColor: colors.lightGrey }}><MapView style={{ flex: 1 }} initialRegion={{ latitude: draft.latitude ?? -15.3875, longitude: draft.longitude ?? -28.2891, latitudeDelta: 0.08, longitudeDelta: 0.08 }} onPress={(event) => update({ latitude: event.nativeEvent.coordinate.latitude, longitude: event.nativeEvent.coordinate.longitude, locationSource: "manual" })}>{draft.latitude !== null && draft.longitude !== null ? <Marker coordinate={{ latitude: draft.latitude, longitude: draft.longitude }} /> : null}</MapView></View><Text style={{ color: colors.slate, fontSize: 11, marginTop: 8 }}>Tap the map to select a point. GPS permission is only requested when you tap Use GPS.</Text><View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}><View style={{ flex: 1 }}><Field label="Latitude" value={draft.latitude?.toString() ?? ""} onChangeText={(value) => update({ latitude: value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value), locationSource: "manual" })} keyboardType="numbers-and-punctuation" /></View><View style={{ flex: 1 }}><Field label="Longitude" value={draft.longitude?.toString() ?? ""} onChangeText={(value) => update({ longitude: value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value), locationSource: "manual" })} keyboardType="numbers-and-punctuation" /></View></View></Card><Card><Text style={{ color: colors.navy, fontSize: 17, fontWeight: "800" }}>3 · Optional contact</Text><Text style={{ color: colors.slate, fontSize: 12, marginTop: 5, marginBottom: 14 }}>Contact details are separate from public map data.</Text><Field label="Name" value={draft.contactName} onChangeText={(contactName) => update({ contactName })} /><Field label="Phone" value={draft.contactPhone} onChangeText={(contactPhone) => update({ contactPhone })} keyboardType="phone-pad" /><Field label="Email" value={draft.contactEmail} onChangeText={(contactEmail) => update({ contactEmail })} autoCapitalize="none" keyboardType="email-address" /></Card><PrimaryButton title={saving ? "Saving…" : online ? "Submit report" : "Save draft / queue when online"} onPress={() => void submit()} loading={saving} /><Text style={{ color: colors.slate, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 12 }}>A reference is issued only after backend confirmation. Offline items remain queued, never submitted.</Text></Screen>;
}
