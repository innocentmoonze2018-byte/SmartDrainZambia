import { useEffect, useRef, useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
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
import { createSubmissionId } from "../../lib/submission";

function createEmptyDraft(): ReportDraft {
  return { submissionId: createSubmissionId(), category: "", description: "", latitude: null, longitude: null, locationSource: "manual", contactName: "", contactEmail: "", contactPhone: "", photos: [] };
}
type ReportStep = 1 | 2 | 3;

export default function ReportScreen() {
  const [draft, setDraft] = useState<ReportDraft>(createEmptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [confirmation, setConfirmation] = useState<ReportConfirmation | null>(null);
  const [online, setOnline] = useState(true);
  const syncingRef = useRef(false);
  const [step, setStep] = useState<ReportStep>(1);

  useEffect(() => {
    void getReportDraft().then((saved) => { if (saved) setDraft({ ...createEmptyDraft(), ...saved }); setLoaded(true); });
    const unsubscribe = NetInfo.addEventListener((state) => { setOnline(state.isConnected !== false); if (state.isConnected) void syncQueue(); });
    void syncQueue();
    return unsubscribe;
    // Queue synchronisation is intentionally independent of form edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (loaded) void saveReportDraft(draft); }, [draft, loaded]);

  function update(patch: Partial<ReportDraft>) { setDraft((current) => ({ ...current, ...patch })); setError(""); setNotice(""); }

  async function syncQueue() {
    if (syncingRef.current || !apiUrl) return;
    syncingRef.current = true;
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
    } finally { syncingRef.current = false; }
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

  function validateDetails() {
    if (!draft.category) { setError("Choose an incident category."); return false; }
    if (draft.description.trim().length < 10) { setError("Describe the problem in at least 10 characters."); return false; }
    setError("");
    return true;
  }

  function validateLocation() {
    if (draft.latitude === null || draft.longitude === null) { setError("Capture GPS or select a location on the map. Blank coordinates are not a location."); return false; }
    if (!Number.isFinite(draft.latitude) || !Number.isFinite(draft.longitude) || Math.abs(draft.latitude) > 90 || Math.abs(draft.longitude) > 180) { setError("Enter a valid latitude and longitude."); return false; }
    setError("");
    return true;
  }

  async function submit() {
    setError(""); setNotice("");
    if (step === 1) {
      if (validateDetails()) setStep(2);
      return;
    }
    if (step === 2) {
      if (validateLocation()) setStep(3);
      return;
    }
    if (!validateDetails()) { setStep(1); return; }
    if (!validateLocation()) { setStep(2); return; }
    if (!apiUrl) { setError("The mobile API URL is not configured. Your draft is safe on this device."); return; }
    setSaving(true);
    try {
      const result = await submitReport(draft);
      await clearReportDraft();
      setDraft(createEmptyDraft());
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

  function goBack() {
    setError(""); setNotice("");
    setStep((current) => current === 3 ? 2 : 1);
  }

  if (confirmation) {
    return <Screen><BrandHeader title="Report confirmed" /><Card style={styles.confirmationCard}><Text style={styles.confirmationEyebrow}>BACKEND CONFIRMATION RECEIVED</Text><Text style={styles.confirmationTitle}>Your report has been submitted.</Text><Text style={styles.confirmationText}>Save the reference and private tracking link.</Text><View style={styles.referenceBox}><Text style={styles.referenceLabel}>REFERENCE NUMBER</Text><Text style={styles.confirmationReference}>{confirmation.referenceNumber}</Text></View><View style={styles.confirmationActions}><PrimaryButton title="Open private tracking link" onPress={() => { if (apiUrl) void Linking.openURL(`${apiUrl}${confirmation.trackingUrl}`); }} /><PrimaryButton title="Back to home" variant="secondary" onPress={() => setConfirmation(null)} /></View></Card><Text style={styles.confirmationNote}>A community submission is an observation, not a verified engineering assessment.</Text></Screen>;
  }

  return (
    <Screen>
      <BrandHeader title="Report a problem" subtitle="Describe, locate and safely document a drainage observation." />
      <ReportProgress step={step} />
      {!online ? <Card style={styles.offlineCard}><Text style={styles.offlineText}>You are offline. Drafts and queued items are not submitted.</Text></Card> : null}
      {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
      {notice ? <Text accessibilityRole="status" style={styles.noticeText}>{notice}</Text> : null}

      {step === 1 ? (
        <Card>
          <Text style={styles.stepTitle}>1 · What is the problem?</Text>
          <Text style={styles.stepDescription}>Choose the closest category.</Text>
          <View style={styles.categoryGrid}>{categories.map((category) => <Pressable key={category.slug} accessibilityRole="button" accessibilityState={{ selected: draft.category === category.slug }} onPress={() => update({ category: category.slug })} style={[styles.categoryChip, draft.category === category.slug && styles.categoryChipSelected]}><Text style={[styles.categoryText, draft.category === category.slug && styles.categoryTextSelected]}>{category.name}</Text></Pressable>)}</View>
          <View style={styles.fieldSpacing}><Field label="Description (required)" value={draft.description} onChangeText={(description) => update({ description })} multiline numberOfLines={5} maxLength={5000} placeholder="What did you observe?" style={styles.descriptionInput} accessibilityLabel="Report description" /></View>
          <View style={styles.photoActions}><View style={styles.flex}><PrimaryButton title="Take photo" variant="secondary" onPress={() => void pickPhotos(true)} /></View><View style={styles.flex}><PrimaryButton title="Choose photos" variant="secondary" onPress={() => void pickPhotos(false)} /></View></View>
          {draft.photos.length ? <View style={styles.photoGrid}>{draft.photos.map((uri, index) => <View key={`${uri}-${index}`} style={styles.photoPreview}><Image source={{ uri }} style={styles.photoImage} accessibilityLabel={`Selected report photograph ${index + 1}`} /><Pressable accessibilityRole="button" accessibilityLabel={`Remove photograph ${index + 1}`} onPress={() => update({ photos: draft.photos.filter((_, photoIndex) => photoIndex !== index) })} style={styles.removePhoto}><Text style={styles.removePhotoText}>Remove</Text></Pressable></View>)}</View> : <Text style={styles.photoHint}>Optional · up to 5 photographs · JPEG, PNG or WebP</Text>}
          <View style={styles.stepActions}><PrimaryButton title="Continue to location" onPress={() => void submit()} /></View>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <Text style={styles.stepTitle}>2 · Where is it?</Text>
          <Text style={styles.stepDescription}>Use GPS or select a point on the map. Blank coordinates are not accepted.</Text>
          <View style={styles.photoActions}><View style={styles.flex}><PrimaryButton title={locating ? "Capturing…" : "Use GPS"} onPress={() => void captureGps()} disabled={locating} /></View><View style={styles.flex}><PrimaryButton title="Manual coordinates" variant="secondary" onPress={() => update({ locationSource: "manual" })} /></View></View>
          <View style={styles.locationMap}><MapView style={styles.map} initialRegion={{ latitude: draft.latitude ?? -15.3875, longitude: draft.longitude ?? 28.2891, latitudeDelta: 0.08, longitudeDelta: 0.08 }} onPress={(event) => update({ latitude: event.nativeEvent.coordinate.latitude, longitude: event.nativeEvent.coordinate.longitude, locationSource: "manual" })} accessibilityLabel="Select report location on map">{draft.latitude !== null && draft.longitude !== null ? <Marker coordinate={{ latitude: draft.latitude, longitude: draft.longitude }} /> : null}</MapView></View>
          <Text style={styles.mapHint}>Tap the map to select a point. GPS permission is only requested when you tap Use GPS.</Text>
          <View style={styles.coordinateRow}><View style={styles.flex}><Field label="Latitude" value={draft.latitude?.toString() ?? ""} onChangeText={(value) => update({ latitude: value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value), locationSource: "manual" })} keyboardType="numbers-and-punctuation" accessibilityLabel="Latitude" /></View><View style={styles.flex}><Field label="Longitude" value={draft.longitude?.toString() ?? ""} onChangeText={(value) => update({ longitude: value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value), locationSource: "manual" })} keyboardType="numbers-and-punctuation" accessibilityLabel="Longitude" /></View></View>
          <View style={styles.stepActions}><PrimaryButton title="Back" variant="secondary" onPress={goBack} /><PrimaryButton title="Continue to contact" onPress={() => void submit()} /></View>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <Text style={styles.stepTitle}>3 · Optional contact</Text>
          <Text style={styles.stepDescription}>Contact details are separate from public map data.</Text>
          <Field label="Name" value={draft.contactName} onChangeText={(contactName) => update({ contactName })} autoComplete="name" accessibilityLabel="Contact name" />
          <Field label="Phone" value={draft.contactPhone} onChangeText={(contactPhone) => update({ contactPhone })} keyboardType="phone-pad" autoComplete="tel" accessibilityLabel="Contact phone" />
          <Field label="Email" value={draft.contactEmail} onChangeText={(contactEmail) => update({ contactEmail })} keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Contact email" />
          <View style={styles.privacyNote}><Text style={styles.privacyText}>Your contact details are optional. Public map records never include reporter identity or contact details.</Text></View>
          <View style={styles.safetyNote}><Text style={styles.safetyText}>Only submit if it is safe. Do not enter a road or waterway to take a photograph.</Text></View>
          <View style={styles.stepActions}><PrimaryButton title="Back" variant="secondary" onPress={goBack} /><PrimaryButton title={saving ? "Saving…" : online ? "Submit report" : "Save draft / queue when online"} onPress={() => void submit()} loading={saving} /></View>
          <Text style={styles.submitHint}>A reference is issued only after backend confirmation. Offline items remain queued, never submitted.</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

function ReportProgress({ step }: { step: ReportStep }) {
  const labels = ["Describe", "Locate", "Submit"];
  return <View style={styles.progress} accessibilityLabel={`Report step ${step} of 3`}>{labels.map((label, index) => { const number = index + 1; return <View key={label} style={styles.progressItem}><View style={[styles.progressCircle, number <= step && styles.progressCircleActive]}><Text style={[styles.progressNumber, number <= step && styles.progressNumberActive]}>{number}</Text></View><Text style={[styles.progressLabel, number === step && styles.progressLabelActive]}>{label}</Text></View>; })}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progress: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 20, paddingHorizontal: 4 },
  progressItem: { flex: 1, alignItems: "center", gap: 6 },
  progressCircle: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.lightGrey },
  progressCircleActive: { backgroundColor: colors.teal },
  progressNumber: { color: colors.slate, fontSize: 12, fontWeight: "800" },
  progressNumberActive: { color: colors.white },
  progressLabel: { color: colors.slate, fontSize: 11, fontWeight: "700" },
  progressLabelActive: { color: colors.teal },
  offlineCard: { backgroundColor: "#FFF3E3", borderColor: "#F3D3A5" },
  offlineText: { color: "#9A5A0B", fontSize: 13, fontWeight: "700", lineHeight: 20 },
  errorText: { color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 14 },
  noticeText: { color: colors.teal, fontSize: 13, lineHeight: 20, marginBottom: 14 },
  stepTitle: { color: colors.navy, fontSize: 18, fontWeight: "800" },
  stepDescription: { color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 14 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryChip: { borderWidth: 1, borderColor: colors.lightGrey, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 10, minHeight: 42, justifyContent: "center" },
  categoryChipSelected: { borderColor: colors.teal, backgroundColor: "#E3F3F3" },
  categoryText: { color: colors.navy, fontSize: 12, fontWeight: "700" },
  categoryTextSelected: { color: colors.teal },
  fieldSpacing: { marginTop: 18 },
  descriptionInput: { minHeight: 110, textAlignVertical: "top" },
  photoActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  photoHint: { color: colors.slate, fontSize: 11, lineHeight: 17, marginTop: 10 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  photoPreview: { width: 82 },
  photoImage: { width: 82, height: 70, borderRadius: 7, backgroundColor: colors.offWhite },
  removePhoto: { minHeight: 32, justifyContent: "center", alignItems: "center" },
  removePhotoText: { color: colors.red, fontSize: 11, fontWeight: "700" },
  stepActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 20 },
  locationMap: { height: 240, borderRadius: 8, overflow: "hidden", marginTop: 14, borderWidth: 1, borderColor: colors.lightGrey },
  map: { flex: 1 },
  mapHint: { color: colors.slate, fontSize: 11, lineHeight: 17, marginTop: 8 },
  coordinateRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  privacyNote: { backgroundColor: colors.offWhite, borderRadius: 8, padding: 14, marginTop: 4 },
  privacyText: { color: colors.slate, fontSize: 12, lineHeight: 18 },
  safetyNote: { backgroundColor: "#FFF3E3", borderRadius: 8, padding: 14, marginTop: 10 },
  safetyText: { color: "#9A5A0B", fontSize: 12, lineHeight: 18 },
  submitHint: { color: colors.slate, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 12 },
  confirmationCard: { backgroundColor: "#E8F5ED", borderColor: "#B9DFCA" },
  confirmationEyebrow: { color: colors.green, fontSize: 12, fontWeight: "800", letterSpacing: 1 },
  confirmationTitle: { color: colors.navy, fontSize: 26, fontWeight: "800", marginTop: 12 },
  confirmationText: { color: colors.slate, fontSize: 14, lineHeight: 21, marginTop: 10 },
  referenceBox: { backgroundColor: colors.white, borderRadius: 8, padding: 16, marginTop: 20 },
  referenceLabel: { color: colors.slate, fontSize: 11, fontWeight: "700" },
  confirmationReference: { color: colors.navy, fontSize: 22, fontWeight: "800", marginTop: 6 },
  confirmationActions: { gap: 12, marginTop: 20 },
  confirmationNote: { color: colors.slate, fontSize: 12, lineHeight: 18 },
});
