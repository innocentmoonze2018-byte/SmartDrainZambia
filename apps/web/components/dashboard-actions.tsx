"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Save, X } from "lucide-react";
import type { DashboardRow } from "@/lib/dashboard-permissions";
import { formatStatus } from "@/lib/constants";

type ActionProps = {
  row: DashboardRow;
  onClose: () => void;
  onSaved: (message: string) => void;
};

type MutationResponse = {
  ok?: boolean;
  error?: string;
  action?: { id?: string; status?: string };
  findingId?: string;
  inspectionStatus?: string;
};

export function MaintenanceActionForm({ row, onClose, onSaved }: ActionProps) {
  const id = useId();
  const [status, setStatus] = useState(String(row.status ?? "recommended"));
  const [title, setTitle] = useState(String(row.title ?? ""));
  const [priority, setPriority] = useState(String(row.priority ?? "medium"));
  const [dueDate, setDueDate] = useState(typeof row.due_date === "string" ? row.due_date : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/maintenance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionId: String(row.id), status, title, priority, dueDate: dueDate || null }),
      });
      const data = await response.json().catch(() => null) as MutationResponse | null;
      if (!response.ok) throw new Error(data?.error || "The maintenance action could not be updated.");
      if (!data || data.ok !== true || data.action?.id !== String(row.id) || data.action.status !== status) {
        throw new Error("The server did not confirm the maintenance update. Refresh the records before retrying; no success was assumed.");
      }
      onSaved("Maintenance action updated. The database workflow was confirmed and the record list has been refreshed.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The maintenance action could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  return <ActionShell title="Update maintenance action" description="Changes use the existing authorised, audited maintenance workflow." onClose={onClose}>
    <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
      {error ? <div role="alert" className="rounded-md border border-[#efc4bf] bg-[#fff0ee] p-3 text-sm text-[#8e332c] sm:col-span-2">{error}</div> : null}
      <label className="min-w-0"><span className="label">Action title</span><input id={`${id}-title`} className="field mt-2" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={200} /></label>
      <label className="min-w-0"><span className="label">Status</span><select id={`${id}-status`} className="field mt-2" value={status} onChange={(event) => setStatus(event.target.value)}>{["recommended", "assigned", "in_progress", "completed", "cancelled"].map((value) => <option key={value} value={value}>{formatStatus(value)}</option>)}</select></label>
      <label className="min-w-0"><span className="label">Priority</span><select id={`${id}-priority`} className="field mt-2" value={priority} onChange={(event) => setPriority(event.target.value)}>{["low", "medium", "high", "urgent"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="min-w-0"><span className="label">Due date</span><input id={`${id}-due`} className="field mt-2" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Saving…" : "Save changes"}</button><button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-md border border-light-grey px-4 py-2 text-sm font-bold text-navy">Cancel</button></div>
    </form>
  </ActionShell>;
}

export function InspectionSubmissionForm({ row, onClose, onSaved }: ActionProps) {
  const id = useId();
  const [conditionRating, setConditionRating] = useState("");
  const [defectClassification, setDefectClassification] = useState("");
  const [fieldNotes, setFieldNotes] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/dashboard/inspections/${encodeURIComponent(String(row.id))}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conditionRating: conditionRating ? Number(conditionRating) : null,
          defectClassification,
          fieldNotes,
          recommendations,
          photoPaths: [],
        }),
      });
      const data = await response.json().catch(() => null) as MutationResponse | null;
      if (!response.ok) throw new Error(data?.error || "The inspection could not be submitted.");
      if (!data || data.ok !== true || typeof data.findingId !== "string" || !data.findingId || data.inspectionStatus !== "completed") {
        throw new Error("The server did not confirm the inspection submission. Refresh the records before retrying; no success was assumed.");
      }
      onSaved("Inspection findings submitted. The inspection and linked report workflow were confirmed and the record list has been refreshed.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The inspection could not be submitted.");
    } finally {
      setSaving(false);
    }
  }

  return <ActionShell title="Submit inspection findings" description="Completing this form uses the existing audited inspection and report workflow." onClose={onClose}>
    <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
      {error ? <div role="alert" className="rounded-md border border-[#efc4bf] bg-[#fff0ee] p-3 text-sm text-[#8e332c] sm:col-span-2">{error}</div> : null}
      <label className="min-w-0"><span className="label">Condition rating (1–5)</span><select id={`${id}-rating`} className="field mt-2" value={conditionRating} onChange={(event) => setConditionRating(event.target.value)}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="min-w-0"><span className="label">Defect classification</span><input id={`${id}-defect`} className="field mt-2" value={defectClassification} onChange={(event) => setDefectClassification(event.target.value)} maxLength={500} /></label>
      <label className="min-w-0 sm:col-span-2"><span className="label">Field notes</span><textarea id={`${id}-notes`} className="field mt-2 min-h-24" value={fieldNotes} onChange={(event) => setFieldNotes(event.target.value)} maxLength={10000} /></label>
      <label className="min-w-0 sm:col-span-2"><span className="label">Recommendations</span><textarea id={`${id}-recommendations`} className="field mt-2 min-h-24" value={recommendations} onChange={(event) => setRecommendations(event.target.value)} maxLength={10000} /></label>
      <p className="text-[11px] leading-5 text-slate sm:col-span-2">No inspection photograph paths are invented or uploaded by this form. Existing private evidence remains unchanged.</p>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Submitting…" : "Submit findings"}</button><button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-md border border-light-grey px-4 py-2 text-sm font-bold text-navy">Cancel</button></div>
    </form>
  </ActionShell>;
}

function ActionShell({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: ReactNode }) {
  return <section className="mt-6 rounded-xl border border-teal/30 bg-white p-5 shadow-sm" aria-label={title}>
    <div className="flex min-w-0 items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold text-navy">{title}</h2><p className="mt-1 text-xs leading-5 text-slate">{description}</p></div><button type="button" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate hover:bg-off-white hover:text-navy" aria-label={`Close ${title}`}><X className="h-4 w-4" /></button></div>
    {children}
  </section>;
}
