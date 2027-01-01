"use client";
/* eslint-disable @next/next/no-img-element -- local object URLs are not Next image assets */

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Crosshair, MapPin, ShieldCheck, Upload, X } from "lucide-react";
import { DrainageMap } from "./drainage-map";
import { ButtonLink } from "./ui";
import { incidentCategories } from "@/lib/constants";
import { validCoordinatePair } from "@/lib/map-utils";
import { prepareReportPhoto } from "@/lib/photo-processing";
import { createSubmissionId, isSubmissionId } from "@/lib/submission";

type LocationValue = { latitude: number; longitude: number; source: "gps" | "manual" | "approximate"; accuracy?: number };
type CategoryValue = { slug: string; name: string; description: string };
type ReportStep = 1 | 2 | 3;
type ReportResult = { referenceNumber: string; trackingUrl: string; duplicate?: boolean };

const submissionStorageKey = "smartdrain.report-submission-id.v1";

function initialSubmissionId(): string {
  if (typeof window === "undefined") return createSubmissionId();
  try {
    const saved = window.sessionStorage.getItem(submissionStorageKey);
    if (isSubmissionId(saved)) return saved.toLowerCase();
    const id = createSubmissionId();
    window.sessionStorage.setItem(submissionStorageKey, id);
    return id;
  } catch {
    return createSubmissionId();
  }
}

const progressSteps = [
  { number: 1, title: "Describe", text: "Category and photographs" },
  { number: 2, title: "Locate", text: "GPS or map selection" },
  { number: 3, title: "Submit", text: "Contact and confirmation" },
] as const;

export function ReportForm() {
  const [categories, setCategories] = useState<CategoryValue[]>(() => incidentCategories.map((item) => ({ ...item })));
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [submissionId] = useState(initialSubmissionId);
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReportResult | null>(null);
  const [locating, setLocating] = useState(false);
  const [step, setStep] = useState<ReportStep>(1);
  const previewUrls = useMemo(() => photos.map((photo) => URL.createObjectURL(photo)), [photos]);
  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);
  const manualLocation = latitude.trim() && longitude.trim() && validCoordinatePair(parsedLatitude, parsedLongitude)
    ? { latitude: parsedLatitude, longitude: parsedLongitude }
    : null;
  const mapLocation = location ?? manualLocation;

  useEffect(() => {
    fetch("/api/public/categories")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Unavailable")))
      .then((data) => { if (Array.isArray(data.categories) && data.categories.length) setCategories(data.categories); })
      .catch(() => { /* Reference categories remain available offline. */ });
  }, []);

  useEffect(() => () => previewUrls.forEach((url) => URL.revokeObjectURL(url)), [previewUrls]);

  function chooseLocation(nextLocation: LocationValue) {
    setLocation(nextLocation);
    setLatitude(String(nextLocation.latitude));
    setLongitude(String(nextLocation.longitude));
    setError("");
  }

  function captureGps() {
    setError("");
    if (!navigator.geolocation) {
      setError("This device does not support GPS. You can select a location on the map instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        chooseLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, source: "gps", accuracy: position.coords.accuracy });
        setLocating(false);
      },
      (positionError) => {
        const message = positionError.code === positionError.PERMISSION_DENIED
          ? "Location permission was not granted. You can still select the location manually on the map."
          : positionError.code === positionError.TIMEOUT
            ? "GPS capture timed out. Try again or select the location manually on the map."
            : "Your current position is unavailable. You can still select the location manually on the map.";
        setError(message);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  async function addPhotos(files: FileList | null) {
    if (!files || processingPhotos) return;
    const selected = Array.from(files);
    const available = Math.max(0, 5 - photos.length);
    if (!available) {
      setError("You can upload up to five photographs.");
      return;
    }
    const accepted = selected.slice(0, available);
    setError(accepted.length < selected.length ? "You can upload up to five photographs." : "");
    if (!accepted.length) return;
    setProcessingPhotos(true);
    try {
      const prepared = await Promise.all(accepted.map((file) => prepareReportPhoto(file)));
      setPhotos((current) => [...current, ...prepared].slice(0, 5));
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "The photograph could not be prepared.");
    } finally {
      setProcessingPhotos(false);
    }
  }

  function validateDetails() {
    if (!category) { setError("Select an incident category."); return false; }
    if (description.trim().length < 10) { setError("Describe the problem in at least 10 characters."); return false; }
    setError("");
    return true;
  }

  function validateLocation() {
    if (!latitude.trim() || !longitude.trim()) {
      setError("Capture GPS or select a valid location on the map. Blank coordinates are not a location.");
      return false;
    }
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setError("Enter a valid latitude and longitude.");
      return false;
    }
    // Continuing from this step is the explicit manual confirmation. The map
    // centre and placeholder values are never used as a fallback location.
    if (!location) setLocation({ latitude: lat, longitude: lng, source: "manual" });
    setError("");
    return true;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (processingPhotos) {
      setError("Please wait while the photographs are prepared.");
      return;
    }
    if (step === 1) {
      if (validateDetails()) setStep(2);
      return;
    }
    if (step === 2) {
      if (validateLocation()) setStep(3);
      return;
    }
    if (!validateDetails() || !validateLocation()) return;

    setSubmitting(true);
    try {
      const body = new FormData();
      body.set("submissionId", submissionId);
      body.set("category", category);
      body.set("description", description);
      body.set("latitude", String(Number(latitude)));
      body.set("longitude", String(Number(longitude)));
      body.set("locationSource", location?.source ?? "manual");
      if (location?.accuracy) body.set("accuracy", String(location.accuracy));
      body.set("contactName", contactName);
      body.set("contactEmail", contactEmail);
      body.set("contactPhone", contactPhone);
      photos.forEach((photo) => body.append("photos", photo));
      const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) body.set("authToken", data.session.access_token);
      } catch {
        // Guest reporting remains available when no browser session exists.
      }
      const response = await fetch("/api/reports", { method: "POST", body, headers: dataAuthHeader(body) });
      const data = await response.json().catch(() => null) as ReportResult & { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "The report could not be saved.");
      if (!data || typeof data.referenceNumber !== "string" || !data.referenceNumber || typeof data.trackingUrl !== "string" || !data.trackingUrl.startsWith("/track")) {
        throw new Error("The backend returned an incomplete confirmation. No success was assumed; please retry safely.");
      }
      try { window.sessionStorage.removeItem(submissionStorageKey); } catch { /* Storage is optional. */ }
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "The report could not be saved.");
    } finally {
      setSubmitting(false);
    }
  }

  function goBack() {
    setError("");
    setStep((current) => current === 3 ? 2 : 1);
  }

  if (result) {
    const absoluteTrackingUrl = `${window.location.origin}${result.trackingUrl}`;
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-light-grey bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e8f5ed] text-[#237a4b]"><CheckCircle2 className="h-7 w-7" /></div>
        <div className="section-kicker mt-6">Backend confirmation received</div>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy">Your report has been submitted.</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate">Keep this reference and the private tracking link. A community submission is an observation, not a verified engineering assessment.</p>
        {result.duplicate ? <p className="mx-auto mt-3 max-w-md text-sm font-semibold text-teal">This report was already received. Your original confirmation is shown again; no duplicate was created.</p> : null}
        <div className="mt-7 rounded-lg bg-off-white p-5"><div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate">Reference number</div><div className="mt-2 break-all font-display text-2xl font-extrabold tracking-wide text-navy">{result.referenceNumber}</div></div>
        <a href={result.trackingUrl} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-teal px-6 py-3 text-sm font-bold text-white hover:bg-[#066b77]">Open private tracking link</a>
        <div className="mt-5 break-all rounded-md border border-light-grey p-3 text-left text-[11px] leading-5 text-slate"><strong className="text-navy">Save this link:</strong> {absoluteTrackingUrl}<br />The access key after # is private and is not sent to the server in the URL.</div>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><ButtonLink href="/map" variant="secondary">Explore the map</ButtonLink><ButtonLink href="/" variant="ghost">Return home</ButtonLink></div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="report-workspace mx-auto max-w-4xl">
      <div className="mb-4 flex items-center gap-3 text-[11px] font-bold text-slate">
        <span className="shrink-0 text-teal">Step {step} of 3</span>
        <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-light-grey" role="progressbar" aria-label="Report progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}><span className="block h-full rounded-full bg-teal transition-[width]" style={{ width: `${(step / 3) * 100}%` }} /></div>
      </div>
      <ol className="mb-8 grid gap-3 sm:grid-cols-3" aria-label="Report progress">
        {progressSteps.map((item, index) => (
          <li key={item.number} aria-current={step === item.number ? "step" : undefined} className={`flex min-w-0 items-center gap-3 border-t-2 pt-3 ${step >= item.number ? "border-teal" : "border-light-grey"}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step >= item.number ? "bg-teal text-white" : "bg-navy text-white"}`}>{step > item.number ? <CheckCircle2 className="h-4 w-4" /> : item.number}</span>
            <div className="min-w-0"><div className="text-sm font-bold text-navy">{item.title}</div><div className="text-[11px] leading-4 text-slate">{item.text}</div></div>
            {index < 2 ? <span className="ml-auto hidden h-px w-5 shrink-0 bg-light-grey md:block" /> : null}
          </li>
        ))}
      </ol>
      {error ? <div role="alert" className="mb-6 rounded-lg border border-[#efc4bf] bg-[#fff0ee] px-4 py-3 text-sm text-[#8e332c]">{error}</div> : null}

      {step === 1 ? (
        <section className="border-b border-light-grey pb-8">
          <StepHeading number="01" title="What is the drainage problem?" description="Choose the closest category and describe what you observed." />
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {categories.map((item) => (
              <button type="button" key={item.slug} onClick={() => { setCategory(item.slug); setError(""); }} className={`rounded-lg border p-4 text-left transition-colors ${category === item.slug ? "border-teal bg-[#e3f3f3]" : "surface-card border-light-grey hover:border-teal"}`} aria-pressed={category === item.slug}>
                <div className="flex min-w-0 items-start justify-between gap-3"><span className="min-w-0 break-words text-sm font-bold leading-5 text-navy">{item.name}</span><span className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${category === item.slug ? "border-teal bg-teal" : "border-light-grey"}`} /></div>
                <p className="mt-2 text-xs leading-5 text-slate">{item.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-6">
            <label className="label" htmlFor="description">Description <span className="font-normal text-slate">(required)</span></label>
            <textarea id="description" className="field min-h-32" value={description} onChange={(event) => { setDescription(event.target.value); setError(""); }} placeholder="For example: water is collecting beside the drain and the inlet appears blocked…" maxLength={5000} />
            <div className="mt-1 text-right text-[11px] text-slate">{description.length}/5000</div>
          </div>
          <div className="mt-5">
            <span className="label">Photographs <span className="font-normal text-slate">(optional, up to 5)</span></span>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#b7cdd2] bg-off-white px-5 py-7 text-center hover:border-teal">
              <Upload className="h-5 w-5 text-teal" /><span className="mt-2 text-sm font-bold text-navy">{processingPhotos ? "Preparing photographs…" : "Add photographs"}</span><span className="mt-1 text-xs text-slate">Resized and compressed in your browser · JPEG, PNG or WebP</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={processingPhotos} className="sr-only" aria-label="Add report photographs" onChange={(event) => { void addPhotos(event.target.files); event.target.value = ""; }} />
            </label>
            {photos.length ? <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">{photos.map((photo, index) => <div key={`${photo.name}-${index}`} className="relative"><img src={previewUrls[index]} alt={`Selected upload ${index + 1}`} className="h-20 w-full rounded-md object-cover" /><button type="button" onClick={() => setPhotos(photos.filter((_, photoIndex) => photoIndex !== index))} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full bg-navy p-1 text-white" aria-label={`Remove ${photo.name}`}><X className="h-3 w-3" /></button><span className="mt-1 block truncate text-[10px] text-slate">{photo.name}</span></div>)}</div> : null}
          </div>
          <div className="mt-8 flex justify-end"><button type="submit" disabled={processingPhotos} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-teal px-6 py-3 text-sm font-bold text-white hover:bg-[#066b77] disabled:opacity-60">Continue to location <ArrowRight className="h-4 w-4" /></button></div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="border-b border-light-grey py-8">
          <StepHeading number="02" title="Where is it?" description="GPS is optional. You can always choose the point manually." />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-sm leading-6 text-slate">Select a point on the map or enter coordinates. Blank coordinates are not accepted.</p>
            <button type="button" onClick={captureGps} disabled={locating} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-teal px-4 py-2 text-sm font-bold text-teal hover:bg-[#e3f3f3] disabled:opacity-50"><Crosshair className="h-4 w-4" />{locating ? "Capturing…" : "Use my GPS"}</button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="latitude">Latitude</label><input id="latitude" className="field" type="number" step="any" inputMode="decimal" value={latitude} onChange={(event) => { setLatitude(event.target.value); setLocation(null); setError(""); }} placeholder="-15.3875" /></div>
            <div><label className="label" htmlFor="longitude">Longitude</label><input id="longitude" className="field" type="number" step="any" inputMode="decimal" value={longitude} onChange={(event) => { setLongitude(event.target.value); setLocation(null); setError(""); }} placeholder="28.2891" /></div>
          </div>
          <div className="mt-5 h-[360px] overflow-hidden rounded-xl border border-light-grey"><DrainageMap selectedLocation={mapLocation} onSelect={(lat, lng) => chooseLocation({ latitude: lat, longitude: lng, source: "manual" })} showLegend={false} showLocationMarker={false} className="h-full" /></div>
          {mapLocation ? <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold leading-5 text-teal" aria-live="polite"><MapPin className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{location?.source === "gps" ? "GPS location captured" : location ? "Map location selected" : "Manual coordinates entered — continue to confirm this location"}{location?.accuracy ? ` · accuracy ±${Math.round(location.accuracy)} m` : ""}</span></div> : <p className="mt-3 text-xs leading-5 text-slate">No location is selected yet. The map centre and coordinate placeholders are not used automatically.</p>}
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button type="button" onClick={goBack} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-light-grey px-5 py-3 text-sm font-bold text-navy hover:border-teal"><ArrowLeft className="h-4 w-4" />Back</button><button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-teal px-6 py-3 text-sm font-bold text-white hover:bg-[#066b77]">Continue to contact <ArrowRight className="h-4 w-4" /></button></div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="py-8">
          <StepHeading number="03" title="Contact and confirmation" description="Contact details are optional and are kept separately from public map data." />
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-[#b9dfca] bg-[#e8f5ed] p-4 text-xs leading-5 text-[#237a4b] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="min-w-0 break-words"><strong>Location confirmed:</strong> {location?.source === "gps" ? "GPS capture" : location ? "manual map selection" : "manual coordinates"} · {mapLocation?.latitude.toFixed(6)}, {mapLocation?.longitude.toFixed(6)}</span></div>
            <button type="button" onClick={() => setStep(2)} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md border border-current px-3 py-2 font-bold">Correct location</button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="contactName">Name</label><input id="contactName" className="field" value={contactName} onChange={(event) => setContactName(event.target.value)} autoComplete="name" /></div>
            <div><label className="label" htmlFor="contactPhone">Phone</label><input id="contactPhone" className="field" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} autoComplete="tel" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="contactEmail">Email</label><input id="contactEmail" className="field" type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} autoComplete="email" /></div>
          </div>
          <div className="mt-6 flex items-start gap-2 rounded-lg bg-off-white p-4 text-xs leading-5 text-slate"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" /><span>Your contact details are optional. Public map records never include reporter identity or contact details.</span></div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#fff3e3] p-4 text-xs leading-5 text-[#9a5a0b]"><Camera className="mt-0.5 h-4 w-4 shrink-0" />Only submit if it is safe. Do not enter a road or waterway to take a photograph.</div>
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button type="button" onClick={goBack} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-light-grey px-5 py-3 text-sm font-bold text-navy hover:border-teal"><ArrowLeft className="h-4 w-4" />Back</button>
            <button type="submit" disabled={submitting} className="inline-flex min-h-12 items-center justify-center rounded-md bg-teal px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#066b77] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Saving report…" : "Submit report"}</button>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate">A reference number is issued only after the backend confirms that the report was saved.</p>
        </section>
      ) : null}
    </form>
  );
}

function StepHeading({ number, title, description }: { number: string; title: string; description: string }) {
  return <div className="flex min-w-0 items-start gap-3"><span className="shrink-0 font-display text-sm font-extrabold text-teal">{number}</span><div className="min-w-0"><h2 className="font-display text-xl font-extrabold leading-7 text-navy">{title}</h2><p className="mt-1 text-sm leading-6 text-slate">{description}</p></div></div>;
}

function dataAuthHeader(body: FormData): HeadersInit {
  const token = body.get("authToken");
  body.delete("authToken");
  return token ? { Authorization: `Bearer ${String(token)}` } : {};
}
