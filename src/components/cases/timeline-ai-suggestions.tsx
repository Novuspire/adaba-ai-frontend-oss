"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { Sparkles } from "lucide-react";
import { suggestionPreview, suggestionResult, type ChronologyEvent } from "@/features/timeline/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function TimelineAISuggestions({ caseId, disabled, onUse, automatic = false }: { automatic?: boolean; caseId: string; disabled: boolean; onUse: (events: ChronologyEvent[], version: number, storyVersion?: number) => void }) {
  const [open, setOpen] = useState(false);
  const [terms, setTerms] = useState("");
  const [preparedTerms, setPreparedTerms] = useState("");
  const [preview, setPreview] = useState<z.infer<typeof suggestionPreview> | null>(null);
  const [result, setResult] = useState<z.infer<typeof suggestionResult> | null>(null);
  const [fictional, setFictional] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  function payload() { return { hide_terms: terms.split(",").map(item => item.trim()).filter(Boolean), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" }; }
  async function prepare() {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError(""); setResult(null); setPreview(null);
    try {
      setPreview(suggestionPreview.parse(await browserApiRequest(`/api/cases/${caseId}/timeline-suggestions/preview`, { method: "POST", body: JSON.stringify(payload()) })));
      setPreparedTerms(terms);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The private preview could not be prepared. Retry or add events yourself."); }
    finally { inFlight.current = false; setBusy(false); }
  }
  const started = useRef(false);
  useEffect(() => {
    if (!automatic || disabled || started.current) return;
    started.current = true;
    void prepare();
    // Prepare once on entry; never send text to the provider without review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automatic, disabled]);
  async function generate() {
    if (!preview || inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      const generated = suggestionResult.parse(await browserApiRequest(`/api/cases/${caseId}/timeline-suggestions/generate`, { method: "POST", body: JSON.stringify({ ...payload(), preview_digest: preview.preview_digest, reviewed_reduced_copy: !automatic, fictional_test: fictional }) }));
      setResult(generated);
      if (automatic && mounted.current && generated.events.length) onUse(generated.events, generated.timeline_version, generated.story_version);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Suggestions could not be prepared. Your story is saved; retry or add events yourself."); }
    finally { inFlight.current = false; setBusy(false); }
  }
  const attempted = useRef<string | null>(null);
  useEffect(() => {
    if (!automatic || disabled || !preview?.automatic_allowed || busy || attempted.current === preview.preview_digest) return;
    attempted.current = preview.preview_digest;
    void generate();
    // A consented story is requested once, never on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automatic, disabled, preview, busy]);
  if (automatic) return <div className="w-full text-sm text-muted-foreground">
    {busy ? <p role="status">Putting your story in order…</p> : null}
    {preview && !preview.automatic_allowed ? <p><Link className="underline underline-offset-4" href={`/survivor/reports/new?caseId=${caseId}`}>Review your choices</Link> if you want AI suggestions. You can add events yourself or continue.</p> : null}
    {result && !result.events.length ? <p role="status">We couldn’t identify separate moments. Add one below, or continue.</p> : null}
    {error ? <div role="alert"><p>We couldn’t prepare your timeline. Your story is saved.</p><Button variant="ghost" disabled={busy} onClick={() => { attempted.current = null; void prepare(); }}>Try again</Button></div> : null}
  </div>;
  return <>
    <Button variant="outline" disabled={disabled} onClick={() => { setOpen(true); setFictional(false); void prepare(); }}><Sparkles aria-hidden className="size-4" />Find events in my story</Button>
    <Dialog open={open} onOpenChange={next => { if (!busy) setOpen(next); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-2xl sm:p-6" showCloseButton={!busy}>
        <DialogHeader><DialogTitle>{result ? "Review suggested events" : "Review before using AI"}</DialogTitle><DialogDescription>{result ? "Review the order. Relative dates use when each part of your story was saved. You can edit every event." : "CFA will receive the reduced text below. Check for identifying details; the story itself is still sensitive."}</DialogDescription></DialogHeader>
        {result ? <>
          {result.events.length ? <ol className="divide-y divide-border">{result.events.map((event, index) => <li key={event.id} className="py-4"><p className="text-xs font-semibold text-brand-primary">Event {index + 1} · {event.reported_time ?? "Date unknown"}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{event.text}</p>{event.order_uncertain ? <p className="mt-2 text-xs text-muted-foreground">Please check where this event belongs.</p> : null}</li>)}</ol> : <p className="text-sm text-muted-foreground">No clear events were found. You can add them yourself.</p>}
          <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Close</Button><Button disabled={!result.events.length} onClick={() => { onUse(result.events, result.timeline_version, result.story_version); setOpen(false); }}>Use these suggestions</Button></div>
        </> : <>
          <div className="space-y-2"><label htmlFor="timeline-hide-terms" className="text-sm font-medium">Other names or details to hide (optional)</label><Input id="timeline-hide-terms" value={terms} disabled={busy} onChange={event => setTerms(event.target.value)} placeholder="Separate each name or detail with a comma" maxLength={4000} /><Button variant="ghost" size="sm" disabled={busy} onClick={() => void prepare()}>Update private preview</Button></div>
          {preview ? <div className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/30 p-4 text-sm leading-6" aria-label="Reduced story shared with CFA" tabIndex={0}>{preview.reduced_text}</div> : busy ? <p role="status" className="text-sm">Preparing the private preview…</p> : null}
          {preview?.fictional_only ? <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={fictional} onChange={event => setFictional(event.target.checked)} disabled={busy} />This is a fictional test story.</label> : null}
          <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!preview || busy || terms !== preparedTerms || (preview.fictional_only && !fictional)} loading={busy && Boolean(preview)} loadingText="Finding events…" onClick={() => void generate()}>Reviewed — suggest events</Button></div>
        </>}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </DialogContent>
    </Dialog>
  </>;
}
