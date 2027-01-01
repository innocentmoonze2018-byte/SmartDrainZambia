"use client";
/* eslint-disable @next/next/no-img-element -- local object URLs are not Next image assets */

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Camera, CheckCircle2, Crosshair, MapPin, Upload, X } from "lucide-react";
import { DrainageMap } from "./drainage-map";
import { ButtonLink } from "./ui";
import { incidentCategories } from "@/lib/constants";

type LocationValue = { latitude: number; longitude: number; source: "gps" | "manual" | "approximate"; accuracy?: number };
type CategoryValue = { slug: string; name: string; description: string };

export function ReportForm() {
  const [categories, setCategories] = useState<CategoryValue[]>(() => incidentCategories.map((item) => ({ ...item })));
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ referenceNumber: string; trackingUrl: string } | null>(null);
  const [locating, setLocating] = useState(false);
  const previewUrls = useMemo(() => photos.map((photo) => URL.createObjectURL(photo)), [photos]);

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
      () => {
        setError("Location permission was not granted. You can still select the location manually on the map.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const next = [...photos, ...Array.from(files)].slice(0, 5);
    setPhotos(next);
    setError(next.length === 5 && files.length + photos.length > 5 ? "You can upload up to five photographs." : "");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!category) return setError("Select an incident category.");
    if (description.trim().length < 10) return setError("Describe the problem in at least 10 characters.");
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return setError("Capture GPS or select a valid location on the map.");
    }
    setSubmitting(true);
    try {
      const body = new FormData();
      body.set("category", category);
      body.set("description", description);
      body.set("latitude", String(lat));
      body.set("longitude", String(lng));
      body.set("locationSource", location?.source ?? "manual");
      if (location?.accuracy) body.set("accuracy", String(location.accuracy));
      body.set("contactName", contactName);
      body.set("contactEmail", contactEmail);
      body.set("contactPhone", contactPhone);
      photos.forEach((photo) => body.append("photos", photo));
      // Include the current session when a registered member is reporting.
      const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) body.set("authToken", data.session.access_token);
      } catch {
        // Guest reporting remains available when no browser session exists.
      }
      const response = await fetch("/api/reports", { method: "POST", body, headers: dataAuthHeader(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The report could not be saved.");
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "The report could not be saved.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const absoluteTrackingUrl = `${window.location.origin}${result.trackingUrl}`;
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-light-grey bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e8f5ed] text-[#237a4b]"><CheckCircle2 className="h-7 w-7" /></div>
        <div className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Backend confirmation received</div>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy">Your report has been submitted.</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate">Keep this reference and the private tracking link. A community submission is an observation, not a verified engineering assessment.</p>
        <div className="mt-7 rounded-lg bg-off-white p-5"><div className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate">Reference number</div><div className="mt-2 break-all font-display text-2xl font-extrabold tracking-wide text-navy">{result.referenceNumber}</div></div>
        <a href={result.trackingUrl} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-teal px-6 py-3 text-sm font-bold text-white hover:bg-[#066b77]">Open private tracking link</a>
        <div className="mt-5 break-all rounded-md border border-light-grey p-3 text-left text-[11px] leading-5 text-slate"><strong className="text-navy">Save this link:</strong> {absoluteTrackingUrl}<br />The access key after # is private and is not sent to the server in the URL.</div>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><ButtonLink href="/map" variant="secondary">Explore the map</ButtonLink><ButtonLink href="/" variant="ghost">Return home</ButtonLink></div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl">
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        {[["1", "Describe", "Category and photographs"], ["2", "Locate", "GPS or map selection"], ["3", "Submit", "Contact and confirmation"]].map(([number, title, text], index) => <div key={number} className="flex min-w-0 items-center gap-3 border-t-2 border-light-grey pt-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{number}</span><div className="min-w-0"><div className="text-sm font-bold text-navy">{title}</div><div className="text-[11px] leading-4 text-slate">{text}</div></div>{index < 2 ? <span className="ml-auto hidden h-px w-5 shrink-0 bg-light-grey md:block" /> : null}</div>)}
      </div>
      {error ? <div role="alert" className="mb-6 rounded-md border border-[#efc4bf] bg-[#fff0ee] px-4 py-3 text-sm text-[#8e332c]">{error}</div> : null}

      <section className="border-b border-light-grey pb-8">
        <div className="flex min-w-0 items-start gap-3"><span className="shrink-0 font-display text-sm font-extrabold text-teal">01</span><div className="min-w-0"><h2 className="font-display text-xl font-extrabold leading-7 text-navy">What is the drainage problem?</h2><p className="mt-1 text-sm text-slate">Choose the closest category and describe what you observed.</p></div></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {categories.map((item) => <button type="button" key={item.slug} onClick={() => setCategory(item.slug)} className={`rounded-md border p-4 text-left transition-colors ${category === item.slug ? "border-teal bg-[#e3f3f3]" : "glass-panel border-light-grey hover:border-teal"}`} aria-pressed={category === item.slug}><div className="flex min-w-0 items-start justify-between gap-3"><span className="min-w-0 break-words text-sm font-bold leading-5 text-navy">{item.name}</span><span className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${category === item.slug ? "border-teal bg-teal" : "border-light-grey"}`} /></div><p className="mt-2 text-xs leading-5 text-slate">{item.description}</p></button>)}
        </div>
        <div className="mt-6"><label className="label" htmlFor="description">Description <span className="font-normal text-slate">(required)</span></label><textarea id="description" className="field min-h-32" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="For example: water is collecting beside the drain and the inlet appears blocked…" maxLength={5000} /><div className="mt-1 text-right text-[11px] text-slate">{description.length}/5000</div></div>
        <div className="mt-5"><label className="label">Photographs <span className="font-normal text-slate">(optional, up to 5)</span></label><label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#b7cdd2] bg-off-white px-5 py-7 text-center hover:border-teal"><Upload className="h-5 w-5 text-teal" /><span className="mt-2 text-sm font-bold text-navy">Add photographs</span><span className="mt-1 text-xs text-slate">JPEG, PNG or WebP · maximum 10 MB each</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => addPhotos(event.target.files)} /></label>{photos.length ? <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">{photos.map((photo, index) => <div key={`${photo.name}-${index}`} className="relative"><img src={previewUrls[index]} alt={`Selected upload ${index + 1}`} className="h-20 w-full rounded-md object-cover" /><button type="button" onClick={() => setPhotos(photos.filter((_, photoIndex) => photoIndex !== index))} className="absolute right-1 top-1 rounded-full bg-navy p-1 text-white" aria-label={`Remove ${photo.name}`}><X className="h-3 w-3" /></button><span className="mt-1 block truncate text-[10px] text-slate">{photo.name}</span></div>)}</div> : null}</div>
      </section>

      <section className="border-b border-light-grey py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><span className="shrink-0 font-display text-sm font-extrabold text-teal">02</span><div className="min-w-0"><h2 className="font-display text-xl font-extrabold leading-7 text-navy">Where is it?</h2><p className="mt-1 text-sm text-slate">GPS is optional. You can always choose the point manually.</p></div></div><button type="button" onClick={captureGps} disabled={locating} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-teal px-4 py-2 text-sm font-bold text-teal hover:bg-[#e3f3f3] disabled:opacity-50"><Crosshair className="h-4 w-4" />{locating ? "Capturing…" : "Use my GPS"}</button></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2"><div><label className="label" htmlFor="latitude">Latitude</label><input id="latitude" className="field" type="number" step="any" value={latitude} onChange={(event) => { setLatitude(event.target.value); setLocation(null); }} placeholder="-15.3875" /></div><div><label className="label" htmlFor="longitude">Longitude</label><input id="longitude" className="field" type="number" step="any" value={longitude} onChange={(event) => { setLongitude(event.target.value); setLocation(null); }} placeholder="28.2891" /></div></div>
        <div className="mt-5 h-[340px] overflow-hidden rounded-lg border border-light-grey"><DrainageMap selectedLocation={location ? { latitude: location.latitude, longitude: location.longitude } : latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : null} onSelect={(lat, lng) => chooseLocation({ latitude: lat, longitude: lng, source: "manual" })} showLegend={false} showLocationMarker={false} className="h-full" /></div>
        {location ? <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold leading-5 text-teal"><MapPin className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{location.source === "gps" ? "GPS location captured" : "Map location selected"}{location.accuracy ? ` · accuracy ±${Math.round(location.accuracy)} m` : ""}</span></div> : null}
      </section>

      <section className="py-8">
        <div className="flex min-w-0 items-start gap-3"><span className="shrink-0 font-display text-sm font-extrabold text-teal">03</span><div className="min-w-0"><h2 className="font-display text-xl font-extrabold leading-7 text-navy">Contact and confirmation</h2><p className="mt-1 text-sm text-slate">Contact details are optional and are kept separately from public map data.</p></div></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="contactName">Name</label><input id="contactName" className="field" value={contactName} onChange={(event) => setContactName(event.target.value)} autoComplete="name" /></div><div><label className="label" htmlFor="contactPhone">Phone</label><input id="contactPhone" className="field" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} autoComplete="tel" /></div><div className="sm:col-span-2"><label className="label" htmlFor="contactEmail">Email</label><input id="contactEmail" className="field" type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} autoComplete="email" /></div></div>
        <div className="mt-6 flex items-start gap-2 rounded-md bg-off-white p-4 text-xs leading-5 text-slate"><Camera className="mt-0.5 h-4 w-4 shrink-0 text-teal" />Only submit if it is safe. Do not enter a road or waterway to take a photograph.</div>
        <button type="submit" disabled={submitting} className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-md bg-teal px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#066b77] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">{submitting ? "Saving report…" : "Submit report"}</button>
        <p className="mt-3 text-[11px] leading-5 text-slate">A reference number is issued only after the backend confirms that the report was saved.</p>
      </section>
    </form>
  );
}

function dataAuthHeader(body: FormData): HeadersInit {
  const token = body.get("authToken");
  body.delete("authToken");
  return token ? { Authorization: `Bearer ${String(token)}` } : {};
}
