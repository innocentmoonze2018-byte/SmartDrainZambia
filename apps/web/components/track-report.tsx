"use client";

import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, Clock3, Search } from "lucide-react";
import { StatusBadge } from "./ui";
import { validTrackingHistory, type TrackingHistoryItem } from "@/lib/tracking-response";

type TrackedReport = { referenceNumber: string; status: string; description: string; category: string; latitude: number | null; longitude: number | null; createdAt: string };

export function TrackReport() {
  const [referenceNumber, setReferenceNumber] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [report, setReport] = useState<TrackedReport | null>(null);
  const [history, setHistory] = useState<TrackingHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function track(reference: string, token: string) {
    if (!reference || !token) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/reports/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ referenceNumber: reference, accessToken: token }) });
      const data = await response.json().catch(() => null) as {
        error?: string;
        report?: TrackedReport | null;
        history?: unknown;
      } | null;
      if (!response.ok) throw new Error(data?.error || "Unable to track this report.");
      const tracked = data?.report;
      const history = data?.history;
      if (!tracked || typeof tracked.referenceNumber !== "string" || typeof tracked.status !== "string"
        || typeof tracked.description !== "string" || typeof tracked.category !== "string" || typeof tracked.createdAt !== "string"
        || !((tracked.latitude === null && tracked.longitude === null)
          || (typeof tracked.latitude === "number" && typeof tracked.longitude === "number"
            && Number.isFinite(tracked.latitude) && Number.isFinite(tracked.longitude)
            && Math.abs(tracked.latitude) <= 90 && Math.abs(tracked.longitude) <= 180))
        || !validTrackingHistory(history)) {
        throw new Error("The tracking response was incomplete. No report details were assumed.");
      }
      setReport(tracked);
      setHistory(history);
    } catch (trackingError) {
      setReport(null);
      setError(trackingError instanceof Error ? trackingError.message : "Unable to track this report.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const reference = params.get("reference") ?? "";
      const token = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("access") ?? "";
      if (reference) setReferenceNumber(reference);
      if (token) setAccessToken(token);
      if (reference && token) void track(reference, token);
    }, 0);
    return () => clearTimeout(timer);
    // Only run for the initial private link.
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void track(referenceNumber, accessToken);
  }

  return (
    <div className="tracking-content mx-auto max-w-3xl">
      <form onSubmit={submit} className="glass-panel rounded-xl p-6 shadow-sm sm:p-8">
        <div className="flex min-w-0 items-start gap-3"><Search className="mt-0.5 h-5 w-5 shrink-0 text-teal" /><h2 className="min-w-0 break-words font-display text-xl font-extrabold leading-7 text-navy">Find your report</h2></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="reference">Reference number</label><input id="reference" className="field font-mono uppercase" value={referenceNumber} onChange={(event) => setReferenceNumber(event.target.value)} placeholder="SD-XXXXXXXXXX" required /></div><div><label className="label" htmlFor="accessToken">Private access key</label><input id="accessToken" className="field font-mono" type="password" value={accessToken} onChange={(event) => setAccessToken(event.target.value)} placeholder="From your tracking link" required /></div></div>
        {error ? <div role="alert" className="mt-5 rounded-md border border-[#efc4bf] bg-[#fff0ee] p-3 text-sm text-[#8e332c]">{error}</div> : null}
        <button type="submit" disabled={loading} className="mt-6 inline-flex min-h-11 items-center rounded-md bg-teal px-5 py-3 text-sm font-bold text-white hover:bg-[#066b77] disabled:opacity-60">{loading ? "Checking…" : "Track report"}</button>
        <p className="mt-4 text-[11px] leading-5 text-slate">The access key after # in your private link is never included in server request URLs. Do not share it publicly.</p>
      </form>
      {report ? <div className="glass-panel mt-6 rounded-xl p-6 sm:p-8"><div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="break-words text-[11px] font-bold uppercase tracking-[0.16em] text-teal">{report.referenceNumber}</div><h2 className="mt-2 break-words font-display text-2xl font-extrabold leading-8 text-navy">{report.category}</h2></div><div className="shrink-0"><StatusBadge status={report.status} /></div></div><p className="mt-5 text-sm leading-6 text-slate">{report.description}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate"><span>Submitted {new Date(report.createdAt).toLocaleString()}</span>{report.latitude !== null && report.longitude !== null ? <span>{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</span> : null}</div><div className="mt-8 border-t border-light-grey pt-6"><h3 className="font-display text-lg font-bold text-navy">Status history</h3><ol className="mt-5 space-y-0">{history.length ? history.map((item, index) => <li key={`${item.created_at}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">{index < history.length - 1 ? <span className="absolute left-[7px] top-4 h-full w-px bg-light-grey" /> : null}<span className="relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-teal bg-white" /><div className="min-w-0 break-words"><div className="text-sm font-bold capitalize leading-5 text-navy">{item.new_status.replaceAll("_", " ")}</div><div className="mt-1 text-xs leading-5 text-slate">{new Date(item.created_at).toLocaleString()}{item.explanation ? ` · ${item.explanation}` : ""}</div></div></li>) : <li className="flex items-center gap-2 text-sm text-slate"><Clock3 className="h-4 w-4" />No status updates yet.</li>}</ol></div><div className="mt-6 flex items-start gap-2 rounded-md bg-[#e8f5ed] p-3 text-xs leading-5 text-[#237a4b]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /><span className="min-w-0">This view is protected by your private access key.</span></div></div> : null}
    </div>
  );
}
