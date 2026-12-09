"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, FileText, Pencil, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { workspaceSchema, type Workspace, type ReviewCase, type PreparationDocument } from "@/features/preparation/schemas";
import { ReportedConduct } from "./reported-conduct";

type Props = { cases: ReviewCase[]; selectedId: string | null; workspace: Workspace | null; error: string | null; audience: "organisation" | "lawyer"; embedded?: boolean; onReviewSaved?: () => void };
const decisionLabels = { reviewed: "Reviewed", changes_requested: "Changes requested" };

function DocumentReview({ item, caseId, assessmentId, onSaved, onDirtyChange, readOnly, draftingMode }: {
  item: PreparationDocument; caseId: string; assessmentId: string; onSaved: () => Promise<void>; onDirtyChange: (value: boolean) => void;
  readOnly: boolean; draftingMode?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text ?? "");
  const [notes, setNotes] = useState(item.review?.notes ?? "");
  const [decision, setDecision] = useState<"reviewed" | "changes_requested">(item.review?.decision ?? "reviewed");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const changed = text !== item.text;
  const dirty = changed || notes !== (item.review?.notes ?? "") || decision !== (item.review?.decision ?? "reviewed");
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy("save"); setError(null);
    try {
      await browserApiRequest(`/api/review/cases/${caseId}/document-reviews`, { method: "POST", body: JSON.stringify({
        assessment_id: assessmentId, document_type: item.type, expected_review_id: item.review?.id ?? null,
        decision, notes, ...(changed ? { edited_text: text } : {}),
      }) });
      await onSaved(); setEditing(false);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Your review could not be saved. Try again."); }
    finally { setBusy(null); }
  }
  async function download(format: "docx" | "pdf") {
    setBusy(format); setError(null);
    try {
      const query = new URLSearchParams({ format, assessment_id: assessmentId });
      if (item.review) query.set("review_id", item.review.id);
      const response = await fetch(`/api/review/cases/${caseId}/documents/${item.type}/download?${query}`, { cache: "no-store" });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message ?? "The download failed. Reload the document and try again.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob), anchor = document.createElement("a");
      anchor.href = url; anchor.download = `case-${caseId}-${item.type}.${format}`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The download failed. Try again."); }
    finally { setBusy(null); }
  }
  return <article className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-7" aria-labelledby="document-title">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 id="document-title" className="font-heading text-xl font-semibold text-foreground">{item.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{item.review ? `${decisionLabels[item.review.decision]} by ${item.review.reviewer}` : "Review pending"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["docx", "pdf"] as const).map((format) => <Button key={format} variant="soft-outline" disabled={Boolean(busy) || dirty || !item.text}
          loading={busy === format} onClick={() => download(format)}><Download aria-hidden="true" />{format === "docx" ? "Word" : "PDF"}</Button>)}
      </div>
    </div>
    {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error} Reload the case if another reviewer made a change.</p> : null}
    {item.text === null ? <p className="py-8 text-muted-foreground">{item.unavailable_reason ?? "This document is not available yet."}</p> : <>
      {item.type === "affidavit" ? <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">{draftingMode === "generic_fallback" ? "Generic draft · Unsworn" : draftingMode === "approved_template" ? "Template-based draft · Unsworn" : "Unsworn draft"}</p>
        {!readOnly ? <Button variant="ghost" disabled={Boolean(busy)} onClick={() => { setEditing(!editing); setText(item.text ?? ""); }}><Pencil aria-hidden="true" />{editing ? "Cancel edit" : "Edit draft"}</Button> : null}
      </div> : null}
      {editing ? <div className="mt-4"><label htmlFor="affidavit-text" className="mb-2 block text-sm font-medium">Affidavit draft text</label>
        <textarea id="affidavit-text" value={text} onChange={(event) => setText(event.target.value)} maxLength={60000}
          className="min-h-96 w-full rounded-lg border border-input bg-background p-4 text-base leading-7 text-foreground focus-visible:outline-2 focus-visible:outline-ring" />
        <p className="mt-2 text-sm text-muted-foreground">Downloads use the last saved version.</p></div>
        : <div className="mt-6 max-w-prose whitespace-pre-wrap break-words text-base leading-7 text-foreground">{item.text}</div>}
      {readOnly ? <div className="mt-8 space-y-3 border-t border-border pt-6"><h3 className="font-heading font-semibold">Review notes</h3><p className="whitespace-pre-wrap text-sm">{item.review?.notes || "No review notes saved."}</p><p className="text-sm text-muted-foreground">Closed case. Documents are read-only.</p></div> : <form onSubmit={save} className="mt-8 space-y-4 border-t border-border pt-6">
        <h3 className="font-heading text-base font-semibold">Document review</h3>
        <div><label htmlFor="review-decision" className="mb-2 block text-sm font-medium">Review outcome</label>
          <select id="review-decision" value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)} disabled={Boolean(busy)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm sm:max-w-xs">
            <option value="reviewed">Reviewed</option><option value="changes_requested">Changes requested</option>
          </select></div>
        <div><label htmlFor="review-notes" className="mb-2 block text-sm font-medium">Review notes{decision === "changes_requested" ? " (required)" : " (optional)"}</label>
          <textarea id="review-notes" value={notes} maxLength={4000} onChange={(event) => setNotes(event.target.value)} required={decision === "changes_requested"}
            disabled={Boolean(busy)} className="min-h-24 w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" /></div>
        <p className="text-sm text-muted-foreground">Saving records your review only. Signing, swearing and filing are separate.</p>
        <div className="flex flex-wrap gap-3"><Button type="submit" loading={busy === "save"} disabled={Boolean(busy) || (decision === "changes_requested" && !notes.trim()) || !text.trim()}>Save review</Button>
          {dirty ? <Button variant="ghost" disabled={Boolean(busy)} onClick={() => { setText(item.text ?? ""); setNotes(item.review?.notes ?? ""); setDecision(item.review?.decision ?? "reviewed"); setEditing(false); }}>Discard changes</Button> : null}</div>
        {dirty ? <p className="text-sm text-muted-foreground">Save or discard changes before switching documents or downloading.</p> : null}
        {item.review ? <p className="text-sm text-muted-foreground">Last saved {new Date(item.review.reviewed_at).toLocaleString()}</p> : null}
      </form>}
    </>}
  </article>;
}

export function CaseDocumentsSection(props: Props) {
  const router = useRouter(), pathname = usePathname();
  const [workspace, setWorkspace] = useState(props.workspace);
  const [error, setError] = useState(props.error);
  const [active, setActive] = useState("affidavit");
  const [pending, startTransition] = useTransition();
  const [requesting, setRequesting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const load = useCallback(async (signal?: AbortSignal) => {
    if (!props.selectedId) return;
    const result = workspaceSchema.parse(await browserApiRequest(`/api/review/cases/${props.selectedId}/documents`, { signal }));
    setWorkspace(result); setError(null);
  }, [props.selectedId]);
  useEffect(() => {
    if (workspace?.status !== "processing" && workspace?.status !== "queued") return;
    const controller = new AbortController();
    const timer = setInterval(() => { load(controller.signal).catch((failure) => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not refresh documents."); }); }, 4000);
    return () => { clearInterval(timer); controller.abort(); };
  }, [workspace?.status, load]);
  async function requestGeneration() {
    if (!props.selectedId) return;
    setRequesting(true); setNotice(null);
    try { await browserApiRequest(`/api/review/cases/${props.selectedId}/triage`, { method: "POST" }); await load(); setNotice("Document generation requested."); }
    catch (failure) { setNotice(failure instanceof Error ? failure.message : "Generation could not be requested."); }
    finally { setRequesting(false); }
  }
  const selected = workspace?.documents.find((item) => item.type === active) ?? workspace?.documents[0];
  const pack = workspace?.assessment?.result.case_preparation;
  const conduct = workspace?.status === "complete" ? workspace.assessment?.result.reported_conduct ?? [] : [];
  return <section className={props.embedded ? "dashboard-typography min-w-0 space-y-5" : "dashboard-typography mx-auto w-full max-w-[1600px] min-w-0 space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7 xl:px-8"}>
    {!props.embedded ? <header className="flex flex-wrap items-start justify-between gap-4"><div>
      <h1 className="dashboard-type-page-title font-heading font-bold text-foreground">Case documents</h1>
      <p className="mt-2 text-sm text-muted-foreground">Review preparation documents for submitted cases.</p>
    </div><Button variant="soft-outline" loading={pending} disabled={dirty} onClick={() => startTransition(() => router.refresh())}><RefreshCw aria-hidden="true" />Reload cases</Button></header> : null}
    {error ? <div role="alert" className="rounded-lg border border-border bg-card p-6"><p>{error}</p><Button className="mt-4" onClick={() => startTransition(() => router.refresh())}>Try again</Button></div> : <>
      {props.cases.length && !props.embedded ? <div className="max-w-md"><label htmlFor="preparation-case" className="mb-2 block text-sm font-semibold">Case</label>
        <select id="preparation-case" value={props.selectedId ?? ""} disabled={pending || dirty} onChange={(event) => startTransition(() => router.push(`${pathname}?case=${event.target.value}`))}
          className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm">
          {props.cases.map((item) => <option key={item.id} value={item.id}>{item.case_no} · {item.status.replaceAll("_", " ")}</option>)}
        </select></div> : !props.cases.length ? <div className="rounded-xl border border-border bg-card px-6 py-12"><FileText aria-hidden="true" className="mb-4 size-7 text-muted-foreground" /><h2 className="font-heading text-lg font-semibold">No cases available</h2><p className="mt-2 text-sm text-muted-foreground">{props.audience === "lawyer" ? "Assigned cases will appear here once survivor-approved sharing is in place." : "Submitted reports will appear here for document review."}</p></div> : null}
      {notice ? <p role="status" className="text-sm text-muted-foreground">{notice}</p> : null}
      {props.audience === "organisation" && conduct.length > 0 ? (
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <ReportedConduct items={conduct} />
        </div>
      ) : null}
      {workspace && workspace.documents.length === 0 ? <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-heading text-lg font-semibold">{workspace.status === "queued" || workspace.status === "processing" ? "Preparing documents…" : workspace.error_code === "story_changed" ? "Case details have changed" : workspace.status === "failed" ? "Document generation failed" : "No draft documents yet"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{workspace.status === "queued" || workspace.status === "processing" ? "This tab updates automatically." : workspace.error_code === "story_changed" ? "The story or timeline changed. Updated drafts are needed before review or download." : "Drafts can be reviewed and downloaded once prepared."}</p>
        {props.audience === "organisation" && workspace.status !== "processing" && workspace.status !== "queued" ? <Button className="mt-4" loading={requesting} onClick={requestGeneration}>Request generation</Button> : null}
      </div> : null}
      {selected && workspace?.assessment ? <div className="grid items-start gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-5"><nav aria-label="Case preparation documents" className="space-y-1 rounded-xl border border-border bg-card p-2">
          {workspace.documents.map((item) => <button key={item.type} type="button" disabled={dirty && item.type !== selected.type} aria-current={selected.type === item.type ? "page" : undefined} onClick={() => { setActive(item.type); setNotice(null); }}
            className={`min-h-14 w-full rounded-lg px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${selected.type === item.type ? "bg-muted text-brand-primary-dark" : "text-foreground hover:bg-muted"}`}>
            <span className="block text-sm font-semibold">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.review ? decisionLabels[item.review.decision] : "Not reviewed"}</span>
          </button>)}
        </nav>{pack ? <details className="rounded-xl border border-border p-4 text-sm"><summary className="cursor-pointer font-medium">Review checklist</summary><ul className="mt-3 list-disc space-y-2 pl-4 text-muted-foreground">{pack.review_checklist.map((item) => <li key={item}>{item}</li>)}</ul></details> : null}
        <details className="px-4 text-sm text-muted-foreground"><summary className="cursor-pointer font-medium">Version details</summary><p className="mt-2 break-all text-xs">Assessment {workspace.assessment.id}</p><p className="mt-2 break-all text-xs">{workspace.assessment.model_id}</p><p className="mt-2 text-xs">{workspace.assessment.prompt_version}</p></details>
        </aside>
        <DocumentReview key={`${props.selectedId}-${workspace.assessment.id}-${selected.type}-${selected.review?.id ?? "pending"}`} item={selected} caseId={props.selectedId!} assessmentId={workspace.assessment.id}
          onDirtyChange={setDirty}
          readOnly={props.cases.find((item) => item.id === props.selectedId)?.status === "closed"}
          draftingMode={pack?.affidavit.drafting_mode}
          onSaved={async () => { await load(); setNotice("Review saved."); props.onReviewSaved?.(); }} />
      </div> : null}
    </>}
  </section>;
}
