"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { EmptyState, StatusBadge } from "./ui";

type Incident = { id: string; reference_number: string; status: string; description: string; created_at: string; category: string; categoryName: string; latitude: number | null; longitude: number | null; responsible_organisation_id: string | null };
type Option = { id: string; name?: string; full_name?: string };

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
  const [selected, setSelected] = useState<Incident | null>(null);
  const [reason, setReason] = useState("");
  const [reasonAction, setReasonAction] = useState<"reject" | "request_info" | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [organisationId, setOrganisationId] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [canAssign, setCanAssign] = useState(false);
  const [acting, setActing] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/incidents", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load incidents.");
      setIncidents(data.incidents ?? []);
      setOrganisations(data.organisations ?? []);
      setInspectors(data.inspectors ?? []);
      setCanAssign(data.canAssign === true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load incidents.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => incidents.filter((incident) => {
    const matchesQuery = !query || `${incident.reference_number} ${incident.description}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "all" || incident.category === category;
    const matchesStatus = status === "all" || incident.status === status;
    const matchesDate = !date || incident.created_at.slice(0, 10) === date;
    return matchesQuery && matchesCategory && matchesStatus && matchesDate;
  }), [incidents, query, category, status, date]);
  const categories = Array.from(new Set(incidents.map((incident) => incident.category)));
  const statuses = Array.from(new Set(incidents.map((incident) => incident.status)));

  async function action(id: string, name: string, extra: Record<string, string> = {}) {
    setActing(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/incidents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action: name, ...extra }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The action could not be completed.");
      setSelected(null);
      setReason("");
      setReasonAction(null);
      setAssignOpen(false);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The action could not be completed.");
    } finally {
      setActing(false);
    }
  }

  function openReason(incident: Incident, name: "reject" | "request_info") {
    setSelected(incident);
    setReasonAction(name);
    setReason("");
  }

  function submitReason(event: FormEvent) {
    event.preventDefault();
    if (selected && reasonAction) void action(selected.id, reasonAction, { reason });
  }

  return <div className="min-w-0"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Incident management</div><h1 className="mt-2 break-words font-display text-3xl font-extrabold leading-tight tracking-tight text-navy">Review community observations.</h1><p className="mt-2 text-sm text-slate">Search, filter and progress reports through the controlled workflow.</p></div><button type="button" onClick={() => void load()} className="glass-panel self-start rounded-md border-light-grey px-4 py-2 text-sm font-bold text-navy hover:border-teal sm:self-auto">Refresh</button></div>{error ? <div role="alert" className="mt-5 rounded-md border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}<div className="glass-panel mt-6 grid gap-3 rounded-lg border-light-grey p-4 sm:grid-cols-2 xl:grid-cols-4"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" /><input className="field field-icon" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference or description" aria-label="Search incidents" /></div><select className="field" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter category"><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item.replaceAll("-", " ")}</option>)}</select><select className="field" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status"><option value="all">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><input className="field" type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Filter submission date" /></div><div className="glass-panel mt-5 overflow-hidden rounded-lg border-light-grey">{loading ? <div className="p-12 text-center text-sm text-slate">Loading incident records…</div> : filtered.length === 0 ? <EmptyState title={incidents.length ? "No matching incidents" : "No incidents visible"} description={incidents.length ? "Adjust the filters to see more records." : "Reports visible to your authorised role will appear here."} /> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr><th className="px-5 py-3">Report</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Location</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Submitted</th><th className="px-5 py-3">Actions</th></tr></thead><tbody className="divide-y divide-light-grey">{filtered.map((incident) => <tr key={incident.id} className="align-top"><td className="px-5 py-4"><div className="font-mono text-xs font-bold text-teal">{incident.reference_number}</div><p className="mt-2 max-w-[280px] truncate text-xs text-slate" title={incident.description}>{incident.description}</p></td><td className="px-5 py-4 text-xs capitalize text-navy">{incident.categoryName}</td><td className="px-5 py-4 font-mono text-[11px] text-slate">{incident.latitude !== null && incident.longitude !== null ? `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}` : "—"}</td><td className="px-5 py-4"><StatusBadge status={incident.status} /></td><td className="px-5 py-4 text-xs text-slate">{new Date(incident.created_at).toLocaleDateString()}</td><td className="px-5 py-4"><button type="button" onClick={() => { setSelected(incident); setReasonAction(null); setAssignOpen(false); }} className="rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy hover:border-teal hover:text-teal">Review</button></td></tr>)}</tbody></table></div>}</div>{selected ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Incident review"><div className="glass-elevated max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl p-6 shadow-2xl"><div className="flex min-w-0 items-start justify-between gap-4"><div className="min-w-0"><div className="break-words font-mono text-xs font-bold text-teal">{selected.reference_number}</div><h2 className="mt-2 break-words font-display text-2xl font-extrabold leading-8 text-navy">{selected.categoryName}</h2><div className="mt-2"><StatusBadge status={selected.status} /></div></div><button type="button" onClick={() => { setSelected(null); setReasonAction(null); setAssignOpen(false); }} className="shrink-0 rounded-md p-2 text-slate hover:bg-off-white" aria-label="Close review"><X className="h-5 w-5" /></button></div><p className="mt-5 break-words rounded-md bg-off-white p-4 text-sm leading-6 text-slate">{selected.description}</p><div className="mt-4 grid gap-3 text-xs text-slate sm:grid-cols-2"><div><span className="font-bold text-navy">Coordinates</span><br />{selected.latitude !== null && selected.longitude !== null ? `${selected.latitude}, ${selected.longitude}` : "Not available"}</div><div><span className="font-bold text-navy">Submitted</span><br />{new Date(selected.created_at).toLocaleString()}</div></div>{reasonAction ? <form onSubmit={submitReason} className="mt-6 border-t border-light-grey pt-5"><label className="label" htmlFor="reason">Explanation {reasonAction === "reject" ? "(required)" : "(optional)"}</label><textarea id="reason" className="field min-h-24" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={reasonAction === "reject" ? "Explain why this report is being rejected…" : "Ask for more information…"} required={reasonAction === "reject"} /><div className="mt-4 flex flex-wrap gap-2"><button type="submit" disabled={acting} className="rounded-md bg-teal px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{acting ? "Saving…" : reasonAction === "reject" ? "Reject report" : "Request information"}</button><button type="button" onClick={() => setReasonAction(null)} className="rounded-md px-4 py-2.5 text-sm font-bold text-slate">Cancel</button></div></form> : assignOpen ? <form onSubmit={(event) => { event.preventDefault(); if (selected) void action(selected.id, "assign", { organisationId, inspectorId, dueDate }); }} className="mt-6 border-t border-light-grey pt-5"><h3 className="font-display text-lg font-bold text-navy">Assign inspection</h3><div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="organisation">Organisation</label><select id="organisation" className="field" value={organisationId} onChange={(event) => setOrganisationId(event.target.value)} required><option value="">Select organisation</option>{organisations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><div><label className="label" htmlFor="inspector">Field inspector</label><select id="inspector" className="field" value={inspectorId} onChange={(event) => setInspectorId(event.target.value)}><option value="">Unassigned</option>{inspectors.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></div><div><label className="label" htmlFor="dueDate">Due date</label><input id="dueDate" className="field" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div></div><div className="mt-5 flex flex-wrap gap-2"><button type="submit" disabled={acting} className="rounded-md bg-teal px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{acting ? "Assigning…" : "Create assignment"}</button><button type="button" onClick={() => setAssignOpen(false)} className="rounded-md px-4 py-2.5 text-sm font-bold text-slate">Cancel</button></div></form> : <div className="mt-6 flex flex-wrap gap-2 border-t border-light-grey pt-5">{selected.status === "submitted" || selected.status === "more_information_required" ? <ActionButton label="Start review" onClick={() => void action(selected.id, "review")} disabled={acting} /> : null}{selected.status === "under_review" ? <><ActionButton label="Verify report" onClick={() => void action(selected.id, "verify")} disabled={acting} /><ActionButton label="Request information" onClick={() => openReason(selected, "request_info")} secondary disabled={acting} /><ActionButton label="Reject" onClick={() => openReason(selected, "reject")} danger disabled={acting} /></> : null}{selected.status === "verified" && canAssign ? <ActionButton label="Assign inspection" onClick={() => setAssignOpen(true)} disabled={acting} /> : null}</div>}</div></div> : null}</div>;
}

function ActionButton({ label, onClick, secondary = false, danger = false, disabled }: { label: string; onClick: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={`inline-flex min-h-10 items-center justify-center rounded-md px-3 py-2 text-left text-xs font-bold disabled:opacity-50 ${danger ? "bg-[#fff0ee] text-[#a43b32]" : secondary ? "border border-light-grey bg-white text-navy" : "bg-teal text-white"}`}>{label}</button>;
}
