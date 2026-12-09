"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Inbox, RefreshCw, LockKeyhole, MessageSquare, ExternalLink } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ReportFeedbackButton } from "./report-feedback-button";
import { feedbackRequest } from "@/features/feedback/client";
import { assigneesSchema, categories, dashboards, detailSchema, pageSchema, statuses, type Dashboard, type FeedbackPage, type FeedbackDetail } from "@/features/feedback/schemas";

type Assignee = { id: string; label: string };
type Props = { dashboard: Dashboard; initialPage: FeedbackPage | null; initialDetail: FeedbackDetail | null; initialAssignees: Assignee[]; canManage: boolean; initialScope: string; initialError: string | null };
const selectClass = "min-h-11 rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-brand-primary disabled:opacity-60";
const dateLabel = (value: string) => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });
function StatusBadge({ status }: { status: FeedbackDetail["status"] }) {
  return <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${status === "resolved" || status === "closed" ? "bg-success/10 text-success" : status === "awaiting_clarification" ? "bg-brand-warm-surface text-brand-gold-ink" : "bg-brand-blue-surface text-brand-primary"}`}>{statuses[status]}</span>;
}
export function FeedbackWorkspaceSection({ dashboard, initialPage, initialDetail, initialAssignees, canManage, initialScope, initialError }: Props) {
  const [page, setPage] = useState(initialPage);
  const [ticket, setTicket] = useState(initialDetail);
  const [assignees, setAssignees] = useState(initialAssignees);
  const [scope, setScope] = useState(initialScope);
  const [status, setStatus] = useState(""); const [category, setCategory] = useState(""); const [role, setRole] = useState("");
  const [error, setError] = useState(initialError || ""); const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState(""); const [internal, setInternal] = useState(false); const [notice, setNotice] = useState("");
  const replyRequestId = useRef<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);
  const generation = useRef(0); const reduced = useReducedMotion();
  const home = dashboard === "lawyer" ? "legal" : dashboard;
  const listPath = useCallback((offset: number, nextScope = scope) => {
    const params = new URLSearchParams({ scope: nextScope, offset: String(offset), limit: "25" });
    if (status) params.set("status", status); if (category) params.set("category", category); if (role) params.set("dashboard", role);
    return `?${params}`;
  }, [scope, status, category, role]);
  const readTicket = useCallback(async (id: string) => {
    const detail = detailSchema.parse(await feedbackRequest(`/${id}`));
    const options = detail.can_manage ? assigneesSchema.parse(await feedbackRequest(`/assignees?ticket_id=${id}`)) : [];
    return { detail, options };
  }, []);
  async function selectTicket(id: string) {
    if (reply.trim() && !window.confirm("Discard your unsent reply and open this ticket?")) return;
    const current = ++generation.current; setBusy(true); setError(""); setNotice("");
    try {
      const result = await readTicket(id);
      if (current === generation.current) { setTicket(result.detail); setAssignees(result.options); setReply(""); replyRequestId.current = null; setInternal(false); window.history.replaceState(null, "", `/${home}/feedback?scope=${scope}&ticket=${id}`);
        if (window.matchMedia("(max-width: 1279px)").matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" })); }
    } catch (e) { if (current === generation.current) setError(e instanceof Error ? e.message : "Feedback could not be loaded."); }
    finally { if (current === generation.current) setBusy(false); }
  }
  const refresh = useCallback(async (offset = 0, nextScope = scope) => {
    const current = ++generation.current; setBusy(true); setError("");
    try {
      const result = pageSchema.parse(await feedbackRequest(listPath(offset, nextScope)));
      const selected = ticket && nextScope === scope ? await readTicket(ticket.id) : null;
      if (current === generation.current) { setPage(result); setScope(nextScope); if (selected) { setTicket(selected.detail); setAssignees(selected.options); } if (nextScope !== scope) window.history.replaceState(null, "", `/${home}/feedback?scope=${nextScope}`); }
    } catch (e) { if (current === generation.current) setError(e instanceof Error ? e.message : "Feedback could not be loaded."); }
    finally { if (current === generation.current) setBusy(false); }
  }, [scope, listPath, home, ticket, readTicket]);
  useEffect(() => { const update = () => { void refresh(); }; window.addEventListener("feedback-submitted", update); return () => window.removeEventListener("feedback-submitted", update); }, [refresh]);
  async function mutate(path: string, method: string, body: unknown, message: string) {
    if (!ticket || busy) return;
    const current = ++generation.current; setBusy(true); setError(""); setNotice("");
    try {
      const updated = detailSchema.parse(await feedbackRequest(`/${ticket.id}${path}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(path === "/replies" ? { ...(body as object), request_id: replyRequestId.current ??= crypto.randomUUID() } : body) }));
      if (current !== generation.current) return;
      setTicket(updated); setNotice(message); if (path === "/replies") { setReply(""); replyRequestId.current = null; }
      const result = pageSchema.parse(await feedbackRequest(listPath(page?.offset || 0)));
      if (current === generation.current) setPage(result);
    } catch (e) { if (current === generation.current) setError(e instanceof Error ? e.message : "Your changes could not be saved. Please retry."); }
    finally { if (current === generation.current) setBusy(false); }
  }
  return <section className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-heading text-2xl font-semibold text-brand-primary-dark">{scope === "inbox" ? "Feedback inbox" : "My feedback"}</h1><p className="mt-2 max-w-xl text-sm text-muted-foreground">{scope === "inbox" ? "Review issues, follow up with testers and track fixes." : "Follow your reports and reply when the team needs more information."}</p></div><div className="flex w-full flex-wrap items-center gap-3 sm:w-auto"><ReportFeedbackButton dashboard={dashboard} placement="page" /><Button variant="outline" className="min-h-11" disabled={busy} onClick={() => void refresh(page?.offset || 0)}><RefreshCw className="size-4" aria-hidden="true" />{busy ? "Loading…" : "Refresh"}</Button></div></header>
    {canManage && <div className="flex gap-2 border-b pb-3" aria-label="Feedback views"><Button variant={scope === "inbox" ? "default" : "ghost"} disabled={busy} onClick={() => { if (scope !== "inbox") { if (reply.trim() && !window.confirm("Discard your unsent reply and change views?")) return; setTicket(null); setReply(""); replyRequestId.current = null; void refresh(0, "inbox"); } }}>Organization inbox</Button><Button variant={scope === "mine" ? "default" : "ghost"} disabled={busy} onClick={() => { if (scope !== "mine") { if (reply.trim() && !window.confirm("Discard your unsent reply and change views?")) return; setTicket(null); setReply(""); replyRequestId.current = null; void refresh(0, "mine"); } }}>My feedback</Button></div>}
    <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void refresh(); }}>
      <label className="grid gap-1.5 text-sm">Status<select className={selectClass} value={status} disabled={busy} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(statuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
      <label className="grid gap-1.5 text-sm">Category<select className={selectClass} value={category} disabled={busy} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{Object.entries(categories).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
      <label className="grid gap-1.5 text-sm">Dashboard<select className={selectClass} value={role} disabled={busy} onChange={e => setRole(e.target.value)}><option value="">All dashboards</option>{Object.entries(dashboards).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label><Button type="submit" variant="outline" disabled={busy}>Apply filters</Button>
    </form>
    {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-card p-4 text-sm text-destructive">{error} <button className="ml-2 underline" onClick={() => void refresh()}>Retry loading</button></div>}
    {notice && <p role="status" className="text-sm text-success">{notice}</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.5fr)]" aria-busy={busy}>
      <div className="overflow-hidden rounded-xl border bg-card"><div className="border-b px-5 py-4 text-sm font-medium">{page ? `${page.total} ${page.total === 1 ? "report" : "reports"}` : "Feedback"}</div>
        {page && page.items.length === 0 ? <div className="space-y-3 px-6 py-12 text-center"><Inbox className="mx-auto size-8 text-muted-foreground" aria-hidden="true" /><h2 className="font-heading font-semibold">No feedback here yet</h2><p className="text-sm text-muted-foreground">{status || category || role ? "Try another filter." : "Select Report an issue to submit feedback."}</p></div> :
          <ul className="max-h-80 divide-y overflow-y-auto xl:max-h-[38rem]">{page?.items.map(item => <li key={item.id}><button type="button" disabled={busy} aria-pressed={ticket?.id === item.id} onClick={() => void selectTicket(item.id)} className={`w-full space-y-3 p-5 text-left transition-colors hover:bg-muted focus-visible:outline-brand-primary disabled:cursor-wait ${ticket?.id === item.id ? "bg-brand-blue-surface" : ""}`}><div className="flex items-center justify-between gap-3"><span className="font-mono text-xs text-muted-foreground">{item.reference}</span><StatusBadge status={item.status} /></div><p className="break-words font-heading font-semibold">{item.title}</p><p className="text-xs text-muted-foreground">{dashboards[item.dashboard]} · {categories[item.category]}</p><p className="text-xs text-muted-foreground">Updated {dateLabel(item.updated_at)} WAT</p></button></li>)}</ul>}
        {page && page.total > page.limit && <div className="flex items-center justify-between gap-2 border-t p-3"><Button variant="ghost" size="sm" disabled={busy || page.offset === 0} onClick={() => void refresh(Math.max(0, page.offset - page.limit))}><ArrowLeft className="size-4" />Previous</Button><span className="text-xs text-muted-foreground">{page.offset + 1}–{Math.min(page.total, page.offset + page.limit)} of {page.total}</span><Button variant="ghost" size="sm" disabled={busy || page.offset + page.limit >= page.total} onClick={() => void refresh(page.offset + page.limit)}>Next<ArrowRight className="size-4" /></Button></div>}
      </div>
      {ticket ? <motion.article ref={detailRef} key={ticket.id} initial={{ opacity: reduced ? 1 : 0.65, transform: reduced ? "none" : "translateY(5px)" }} animate={{ opacity: 1, transform: "translateY(0px)" }} transition={{ duration: 0.18 }} className="min-w-0 scroll-mt-20 space-y-6 rounded-xl border bg-card p-5 sm:p-6">
        <header className="space-y-3"><div className="flex flex-wrap items-center gap-3"><span className="font-mono text-xs text-muted-foreground">{ticket.reference}</span><StatusBadge status={ticket.status} /></div><h2 className="break-words font-heading text-xl font-semibold">{ticket.title}</h2><p className="text-sm text-muted-foreground">{ticket.reporter_label} · {dashboards[ticket.dashboard]} · {categories[ticket.category]}</p></header>
        <p className="whitespace-pre-wrap break-words text-sm leading-7">{ticket.description}</p>
        <dl className="grid gap-3 border-y py-4 text-xs sm:grid-cols-2"><div><dt className="text-muted-foreground">Submitted</dt><dd className="mt-1">{dateLabel(ticket.created_at)} WAT</dd></div><div><dt className="text-muted-foreground">Application version</dt><dd className="mt-1 break-all font-mono">{ticket.app_version}</dd></div><div className="sm:col-span-2"><dt className="text-muted-foreground">Reported page</dt><dd className="mt-1 break-all">{ticket.page_path || "Not supplied"}</dd></div></dl>
        {ticket.screenshots.length > 0 && <section className="space-y-3"><h3 className="font-heading text-sm font-semibold">Screenshots</h3><div className="grid gap-3 sm:grid-cols-2">{ticket.screenshots.map(image => <a key={image.id} href={`/api/feedback/${ticket.id}/screenshots/${image.id}`} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border focus-visible:outline-brand-primary"><Image src={`/api/feedback/${ticket.id}/screenshots/${image.id}`} alt={`Attached screenshot: ${image.filename}`} width={1200} height={800} unoptimized className="h-36 w-full bg-muted object-contain" /><span className="flex items-center gap-2 p-3 text-xs"><span className="min-w-0 flex-1 truncate">{image.filename}</span><ExternalLink className="size-3 shrink-0" aria-hidden="true" /></span></a>)}</div></section>}
        {ticket.can_manage && <div className="grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-2"><label className="grid gap-2 text-sm">Status<select disabled={busy} className={selectClass} value={ticket.status} onChange={e => void mutate("", "PATCH", { status: e.target.value }, "Status updated.")}>{Object.entries(statuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label><label className="grid gap-2 text-sm">Assigned to<select disabled={busy} className={selectClass} value={ticket.assignee_id || ""} onChange={e => void mutate("", "PATCH", { assignee_id: e.target.value || null }, "Assignment updated.")}><option value="">Unassigned</option>{ticket.assignee_id && !assignees.some(x => x.id === ticket.assignee_id) && <option value={ticket.assignee_id}>{ticket.assignee_label || "Current assignee"}</option>}{assignees.map(person => <option key={person.id} value={person.id}>{person.label}</option>)}</select></label></div>}
        <section className="space-y-4"><h3 className="flex items-center gap-2 font-heading font-semibold"><MessageSquare className="size-4" aria-hidden="true" />Conversation</h3>{ticket.entries.length === 0 && <p className="text-sm text-muted-foreground">No replies yet.</p>}{ticket.entries.map(entry => <div key={entry.id} className={`rounded-lg p-4 ${entry.internal ? "bg-brand-warm-surface" : "bg-muted"}`}><div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">{entry.author_label}</span>{entry.internal && <span className="inline-flex items-center gap-1 text-brand-gold-ink"><LockKeyhole className="size-3" aria-hidden="true" />Internal note</span>}<span>{dateLabel(entry.created_at)} WAT</span></div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{entry.body}</p></div>)}</section>
        {ticket.status === "closed" ? <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">This feedback is closed. {ticket.can_manage ? "Change its status to reopen the conversation." : "Open a new report if you need more help."}</p> : <form className="space-y-3 border-t pt-5" onSubmit={e => { e.preventDefault(); void mutate("/replies", "POST", { body: reply, internal }, internal ? "Internal note added." : "Reply sent."); }}><label htmlFor="feedback-reply" className="block text-sm font-medium">{internal ? "Internal note" : "Reply"}</label>{ticket.can_manage && <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={internal} disabled={busy} onChange={e => { setInternal(e.target.checked); replyRequestId.current = null; }} />Private note — visible to staff and developers only</label>}<Textarea id="feedback-reply" required maxLength={6000} rows={4} value={reply} disabled={busy} onChange={e => { setReply(e.target.value); replyRequestId.current = null; }} placeholder={internal ? "Add context for the team…" : "Write a reply…"} /><Button type="submit" disabled={busy || !reply.trim()}>{busy ? "Saving…" : internal ? "Add internal note" : "Send reply"}</Button></form>}
      </motion.article> : <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Choose a report to read its details and conversation.</div>}
    </div>
  </section>;
}
