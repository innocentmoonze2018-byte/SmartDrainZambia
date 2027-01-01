"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, FileText, RefreshCw, Search } from "lucide-react";
import { EmptyState, StatusBadge, cn } from "./ui";
import { MetricCard, PageHeading, Panel } from "./design-primitives";
import { formatStatus } from "@/lib/constants";
import { isPubliclyApprovableReportStatus, locationSourceLabel } from "@/lib/map-utils";

type Incident = {
  id: string;
  reference_number: string;
  status: string;
  description: string;
  created_at: string;
  category: string;
  categoryName: string;
  latitude: number | null;
  longitude: number | null;
  responsible_organisation_id: string | null;
  public_map_approved?: boolean;
  public_map_location_source?: string;
  can_review?: boolean;
  can_assign?: boolean;
  can_publish?: boolean;
};
type Option = { id: string; name?: string; full_name?: string };
type ReasonAction = "reject" | "request_info";

export function IncidentManager() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [organisations, setOrganisations] = useState<Option[]>([]);
  const [inspectors, setInspectors] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reasonAction, setReasonAction] = useState<ReasonAction | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [organisationId, setOrganisationId] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [canAssign, setCanAssign] = useState(false);
  const [acting, setActing] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/incidents", { cache: "no-store" });
      const data = await response.json().catch(() => null) as {
        error?: string;
        incidents?: Incident[];
        organisations?: Option[];
        inspectors?: Option[];
        canAssign?: boolean;
      } | null;
      if (!response.ok) throw new Error(data?.error || "Unable to load incidents.");
      if (!data || !Array.isArray(data.incidents) || !Array.isArray(data.organisations) || !Array.isArray(data.inspectors)) {
        throw new Error("The incident response was incomplete. No records or permissions were assumed.");
      }
      setIncidents(data.incidents);
      setOrganisations(data.organisations);
      setInspectors(data.inspectors);
      setCanAssign(data.canAssign === true);
      return true;
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load incidents.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(() => incidents.filter((incident) => {
    const search = query.trim().toLowerCase();
    const matchesQuery = !search || `${incident.reference_number} ${incident.description} ${incident.categoryName}`.toLowerCase().includes(search);
    const matchesCategory = category === "all" || incident.category === category;
    const matchesStatus = status === "all" || incident.status === status;
    const matchesDate = !date || incident.created_at.slice(0, 10) === date;
    return matchesQuery && matchesCategory && matchesStatus && matchesDate;
  }), [incidents, query, category, status, date]);

  const categories = useMemo(() => Array.from(new Map(incidents.map((incident) => [incident.category, incident.categoryName])).entries()).sort((a, b) => a[1].localeCompare(b[1])), [incidents]);
  const statuses = useMemo(() => Array.from(new Set(incidents.map((incident) => incident.status))).sort(), [incidents]);
  const selected = incidents.find((incident) => incident.id === selectedId) ?? null;
  const awaiting = incidents.filter((incident) => ["submitted", "under_review", "more_information_required"].includes(incident.status)).length;
  const verified = incidents.filter((incident) => !["submitted", "under_review", "more_information_required", "rejected", "duplicate"].includes(incident.status)).length;
  const resolved = incidents.filter((incident) => incident.status === "resolved").length;
  const metrics = [
    { label: "Visible incidents", value: incidents.length, helper: "Records returned to your role", icon: FileText, tone: "teal" as const },
    { label: "Awaiting review", value: awaiting, helper: "Submitted or needs attention", icon: Clock3, tone: "amber" as const },
    { label: "Verified / in workflow", value: verified, helper: "Beyond initial review", icon: CheckCircle2, tone: "teal" as const },
    { label: "Resolved", value: resolved, helper: "Reports marked resolved", icon: CheckCircle2, tone: "green" as const },
  ];

  async function action(id: string, name: string, extra: Record<string, string> = {}) {
    setActing(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/dashboard/incidents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action: name, ...extra }) });
      const data = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "The action could not be completed.");
      if (!data || data.ok !== true) throw new Error("The server did not confirm the action. Refresh the incident queue before retrying; no success was assumed.");
      closeReview();
      const refreshed = await load();
      if (!refreshed) {
        setError("The action was saved, but the incident queue could not be refreshed. Use Refresh to confirm the updated records before another action.");
        return;
      }
      setNotice("Action saved. The database workflow was confirmed and the incident queue has been refreshed.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The action could not be completed.");
    } finally {
      setActing(false);
    }
  }

  function openReview(incident: Incident) {
    setSelectedId(incident.id);
    setReasonAction(null);
    setAssignOpen(false);
    setReason("");
  }

  function closeReview() {
    setSelectedId(null);
    setReasonAction(null);
    setAssignOpen(false);
    setReason("");
  }

  function openReason(incident: Incident, name: ReasonAction) {
    setSelectedId(incident.id);
    setReasonAction(name);
    setAssignOpen(false);
    setReason("");
  }

  function submitReason(event: FormEvent) {
    event.preventDefault();
    if (selected && reasonAction && reason.trim().length >= 3) void action(selected.id, reasonAction, { reason });
  }

  const refresh = <button type="button" onClick={() => { setNotice(""); void load(); }} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-light-grey bg-white px-4 py-2 text-sm font-bold text-navy hover:border-teal"><RefreshCw className="h-4 w-4" />Refresh</button>;

  return (
    <div className="min-w-0">
      <PageHeading eyebrow="Incident management" title="Review community observations." description="Search, filter and progress reports through the controlled workflow. Metrics use records visible to your role." actions={refresh} />
      {error ? <div role="alert" className="mt-5 rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}
      {notice ? <div role="status" className="mt-5 rounded-lg border border-[#b9dfca] bg-[#e8f5ed] p-4 text-sm font-semibold text-[#237a4b]">{notice}</div> : null}

      {error && incidents.length === 0 ? <Panel className="mt-6"><EmptyState title="Incident records unavailable" description="Verified records could not be loaded. No substitute or demonstration statistics are shown." /></Panel> : <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>}

      <Panel className="mt-6 p-4" >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="min-w-0"><span className="label">Search</span><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" /><input className="field field-icon" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Reference, description or category" aria-label="Search incidents" /></div></label>
          <label className="min-w-0"><span className="label">Category</span><select className="field" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></label>
          <label className="min-w-0"><span className="label">Status</span><select className="field" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{formatStatus(item)}</option>)}</select></label>
          <label className="min-w-0"><span className="label">Submission date</span><input className="field" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        </div>
      </Panel>

      {selected ? (
        <Panel className="mt-6 border-teal/40" title={selected.reference_number} description={selected.categoryName} action={<button type="button" onClick={closeReview} className="inline-flex min-h-11 items-center rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-slate hover:text-navy">Close review</button>}>
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-3"><StatusBadge status={selected.status} /><span className="text-xs text-slate">Submitted {new Date(selected.created_at).toLocaleString()}</span></div>
            <p className="mt-5 break-words rounded-lg bg-off-white p-4 text-sm leading-6 text-slate">{selected.description}</p>
            <dl className="mt-4 grid gap-3 text-xs leading-5 text-slate sm:grid-cols-2">
              <div><dt className="font-bold text-navy">Coordinates</dt><dd className="mt-1 font-mono">{selected.latitude !== null && selected.longitude !== null ? `${selected.latitude}, ${selected.longitude}` : "Not available"}</dd></div>
              <div><dt className="font-bold text-navy">Public map</dt><dd className="mt-1">{selected.public_map_approved ? `Approved (${locationSourceLabel(selected.public_map_location_source, "public")})` : "Not published"}</dd></div>
            </dl>

            {reasonAction ? (
              <form onSubmit={submitReason} className="mt-6 border-t border-light-grey pt-5">
                <label className="label" htmlFor="reason">Explanation (required)</label>
                <textarea id="reason" className="field min-h-24" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={reasonAction === "reject" ? "Explain why this report is being rejected…" : "Ask for the information needed to continue…"} required minLength={3} />
                <div className="mt-4 flex flex-wrap gap-2"><button type="submit" disabled={acting} className="min-h-11 rounded-md bg-teal px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{acting ? "Saving…" : reasonAction === "reject" ? "Reject report" : "Request information"}</button><button type="button" onClick={() => setReasonAction(null)} className="min-h-11 rounded-md px-4 py-2.5 text-sm font-bold text-slate">Cancel</button></div>
              </form>
            ) : assignOpen ? (
              <form onSubmit={(event) => { event.preventDefault(); if (selected) void action(selected.id, "assign", { organisationId, inspectorId, dueDate }); }} className="mt-6 border-t border-light-grey pt-5">
                <h3 className="font-display text-lg font-bold text-navy">Assign inspection</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><label className="label" htmlFor="organisation">Organisation</label><select id="organisation" className="field" value={organisationId} onChange={(event) => setOrganisationId(event.target.value)} required><option value="">Select organisation</option>{organisations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
                  <div><label className="label" htmlFor="inspector">Field inspector</label><select id="inspector" className="field" value={inspectorId} onChange={(event) => setInspectorId(event.target.value)}><option value="">Unassigned</option>{inspectors.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></div>
                  <div><label className="label" htmlFor="dueDate">Due date</label><input id="dueDate" className="field" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2"><button type="submit" disabled={acting} className="min-h-11 rounded-md bg-teal px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{acting ? "Assigning…" : "Create assignment"}</button><button type="button" onClick={() => setAssignOpen(false)} className="min-h-11 rounded-md px-4 py-2.5 text-sm font-bold text-slate">Cancel</button></div>
              </form>
            ) : (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-light-grey pt-5">
                {selected.can_review === true && (selected.status === "submitted" || selected.status === "more_information_required") ? <ActionButton label="Start review" onClick={() => void action(selected.id, "review")} disabled={acting} /> : null}
                {selected.can_review === true && selected.status === "under_review" ? <><ActionButton label="Verify report" onClick={() => void action(selected.id, "verify")} disabled={acting} /><ActionButton label="Request information" onClick={() => openReason(selected, "request_info")} secondary disabled={acting} /><ActionButton label="Reject" onClick={() => openReason(selected, "reject")} danger disabled={acting} /></> : null}
                {selected.status === "verified" && canAssign && selected.can_assign === true ? <ActionButton label="Assign inspection" onClick={() => setAssignOpen(true)} disabled={acting} /> : null}
                {!selected.public_map_approved && selected.can_publish === true && isPubliclyApprovableReportStatus(selected.status) ? <ActionButton label="Publish exact location" onClick={() => void action(selected.id, "publish")} disabled={acting} /> : null}
                {selected.public_map_approved && selected.can_publish === true ? <ActionButton label="Remove from public map" onClick={() => void action(selected.id, "unpublish")} secondary disabled={acting} /> : null}
                {selected.status === "resolved" || selected.status === "rejected" || selected.status === "duplicate" ? <p className="text-xs leading-5 text-slate">This report is in a closed or inactive workflow state.</p> : null}
              </div>
            )}
          </div>
        </Panel>
      ) : null}

      <Panel title="Incident queue" description="Select a report to review its details and available actions" className="mt-6 overflow-hidden" action={<span className="text-xs font-bold text-teal">{filtered.length} shown</span>}>
        {loading ? <div className="p-12 text-center text-sm text-slate">Loading incident records…</div> : error && incidents.length === 0 ? <EmptyState title="Incident records unavailable" description="Verified records could not be loaded. No substitute or demonstration rows are shown." /> : filtered.length === 0 ? <EmptyState title={incidents.length ? "No matching incidents" : "No incidents visible"} description={incidents.length ? "Adjust the filters to see more records." : "Reports visible to your authorised role will appear here."} /> : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr><th className="px-5 py-3">Report</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Location</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Submitted</th><th className="px-5 py-3">Actions</th></tr></thead>
                <tbody className="divide-y divide-light-grey">{filtered.map((incident) => <tr key={incident.id} className="align-top"><td className="px-5 py-4"><div className="font-mono text-xs font-bold text-teal">{incident.reference_number}</div><p className="mt-2 max-w-[280px] truncate text-xs text-slate" title={incident.description}>{incident.description}</p></td><td className="px-5 py-4 text-xs text-navy">{incident.categoryName}</td><td className="px-5 py-4 font-mono text-[11px] text-slate">{incident.latitude !== null && incident.longitude !== null ? `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}` : "—"}</td><td className="px-5 py-4"><StatusBadge status={incident.status} /></td><td className="px-5 py-4 text-xs text-slate">{new Date(incident.created_at).toLocaleDateString()}</td><td className="px-5 py-4"><button type="button" onClick={() => openReview(incident)} className="min-h-11 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy hover:border-teal hover:text-teal">Review</button></td></tr>)}</tbody>
              </table>
            </div>
            <ul className="divide-y divide-light-grey lg:hidden">{filtered.map((incident) => <li key={incident.id} className="p-4"><div className="flex items-start justify-between gap-3"><span className="break-words font-mono text-xs font-bold text-teal">{incident.reference_number}</span><StatusBadge status={incident.status} /></div><div className="mt-2 text-sm font-bold text-navy">{incident.categoryName}</div><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate">{incident.description}</p><div className="mt-3 flex items-center justify-between gap-3"><span className="text-[11px] text-slate">{new Date(incident.created_at).toLocaleDateString()}</span><button type="button" onClick={() => openReview(incident)} className="min-h-11 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy hover:border-teal">Review</button></div></li>)}</ul>
          </>
        )}
      </Panel>
    </div>
  );
}

function ActionButton({ label, onClick, secondary = false, danger = false, disabled }: { label: string; onClick: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={cn("inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2.5 text-left text-xs font-bold disabled:opacity-50", danger ? "bg-[#fff0ee] text-[#a43b32]" : secondary ? "border border-light-grey bg-white text-navy" : "bg-teal text-white")}>{label}</button>;
}
