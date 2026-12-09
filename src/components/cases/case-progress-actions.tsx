"use client";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { browserApiRequest } from "@/lib/api/browser";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
const labels = { start_review: "Start review", request_information: "Request information", clear_attention: "Mark request reviewed", mark_court_ready: "Mark court ready", close: "Close case", reopen: "Reopen case", return_to_review: "Return to review" } as const;
const state = z.object({ status: z.string(), action_needed: z.boolean(), updated_at: z.string().datetime({ offset: true }), actions: z.array(z.enum(["start_review", "request_information", "clear_attention", "mark_court_ready", "close", "reopen", "return_to_review"])) });
type Action = keyof typeof labels;
export function CaseProgressActions({ caseId, onSaved }: { caseId: string; onSaved?: () => void }) {
  const client = useQueryClient(), router = useRouter();
  const query = useQuery({ queryKey: ["case-progress", caseId], queryFn: async ({ signal }) => state.parse(await browserApiRequest(`/api/review/cases/${caseId}/progress`, { signal })), retry: false });
  const [action, setAction] = useState<Action | "">(""), [note, setNote] = useState(""), [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const attempt = useRef<{ body: string; requestId: string } | null>(null);
  async function save() {
    if (!query.data || !action || busy) return;
    const payload = { action, note: note.trim(), documents_reviewed: confirmed, expected_updated_at: query.data.updated_at };
    const body = JSON.stringify(payload);
    if (attempt.current?.body !== body) attempt.current = { body, requestId: crypto.randomUUID() };
    setBusy(true); setError("");
    try {
      const result = state.parse(await browserApiRequest(`/api/review/cases/${caseId}/progress`, { method: "POST", body: JSON.stringify({ ...payload, request_id: attempt.current.requestId }) }));
      client.setQueryData(["case-progress", caseId], result);
      await client.invalidateQueries({ queryKey: ["survivor-case-snapshot", caseId] });
      setAction(""); setNote(""); setConfirmed(false); attempt.current = null; setNotice("Case progress saved. The survivor can see this update."); onSaved?.(); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The change could not be saved. Please retry."); }
    finally { setBusy(false); }
  }
  return <section aria-label="Case progress actions" className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
    <h2 className="font-heading text-base font-semibold text-brand-primary-dark">Case progress</h2>
    {query.isPending ? <p role="status" className="text-sm text-muted-foreground">Loading available actions…</p> : query.isError ? <div role="alert" className="space-y-2 text-sm"><p>Case progress could not be loaded.</p><Button variant="outline" onClick={() => void query.refetch()}>Retry</Button></div> : <>
      <p className="text-sm text-muted-foreground">{query.data.status.replaceAll("_", " ")}{query.data.action_needed ? " · Survivor action needed" : ""}</p>
      {!action ? <div className="flex flex-wrap gap-2">{query.data.actions.map(item => <Button key={item} variant="outline" size="sm" onClick={() => { setAction(item); setError(""); setNotice(""); }}>{labels[item]}</Button>)}{!query.data.actions.length ? <p className="text-sm text-muted-foreground">This case is read-only.</p> : null}</div> : <form className="space-y-3" onSubmit={event => { event.preventDefault(); void save(); }}>
        <label className="block text-sm font-medium" htmlFor={`progress-note-${caseId}`}>{labels[action]} — note for the survivor</label>
        <Textarea id={`progress-note-${caseId}`} required minLength={5} maxLength={2000} value={note} disabled={busy} onChange={event => setNote(event.target.value)} placeholder="Explain the next step in plain language." />
        <p className="text-xs text-muted-foreground">This explanation is visible to the survivor. Keep internal notes out of it.</p>
        {action === "mark_court_ready" ? <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} className="mt-1 size-4" />I confirm the required case documents have been reviewed. Court ready does not mean filed, sworn or approved by a court.</label> : null}
        {action === "clear_attention" ? <p className="text-sm text-muted-foreground">Only clear this after reviewing the survivor’s response and confirming no information request remains outstanding.</p> : null}
        {action === "close" ? <p className="text-sm text-muted-foreground">Closing makes this case read-only. Organization staff can reopen it with a recorded explanation.</p> : null}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || note.trim().length < 5 || (action === "mark_court_ready" && !confirmed)}>{busy ? "Saving…" : labels[action]}</Button><Button type="button" variant="ghost" disabled={busy} onClick={() => { setAction(""); setError(""); }}>Cancel</Button></div>
      </form>}
    </>}
    {error ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>{error}</p><Button variant="outline" disabled={busy} onClick={() => void query.refetch()}>Refresh case</Button></div> : null}
    {notice ? <p role="status" className="text-sm text-success">{notice}</p> : null}
  </section>;
}
