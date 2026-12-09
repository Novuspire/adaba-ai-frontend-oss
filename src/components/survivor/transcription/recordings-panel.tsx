"use client";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { TranscriptionProgress } from "./transcription-progress";
import { motion, useReducedMotion } from "motion/react";
import { CircleCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, buttonVariants } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { storySchema } from "@/features/story/schema";
import { appliedTranscriptSchema, getRecordings, recordingsKey, type SavedRecording } from "@/features/transcription/api";

function TranscriptReadyNotice({ action }: { action: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return <motion.div
    initial={reduceMotion === false ? { opacity: 0.85, y: 6 } : false}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex min-w-0 items-start gap-3">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-brand-primary" />
      <div className="min-w-0">
        <h2 className="font-heading text-lg font-bold leading-6 text-brand-primary">Your transcript is ready</h2>
        <p className="mt-1 text-sm leading-6 text-brand-primary-dark">Review the text before adding it to your story.</p>
      </div>
    </div>
    {action}
  </motion.div>;
}

function TranscriptReview({ recording, caseId, expectedVersion, baseText, disabled, onApplied }: {
  recording: SavedRecording; caseId: string; expectedVersion?: number; baseText?: string; disabled?: boolean;
  onApplied?: (text: string, version: number) => void;
}) {
  const client = useQueryClient();
  const reviewId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(recording.transcript ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function apply() {
    setBusy(true); setError("");
    try {
      const version = expectedVersion ?? storySchema.parse(await browserApiRequest(`/api/cases/${caseId}/story`)).version;
      const result = appliedTranscriptSchema.parse(await browserApiRequest(`/api/transcriptions/recordings/${recording.id}/apply`, {
        method: "POST", body: JSON.stringify({ text: text.trim(), expected_version: version, ...(baseText !== undefined ? { base_text: baseText } : {}) }),
      }));
      onApplied?.(result.story.pending_text ?? result.story.current_text, result.story.version);
      client.setQueryData(["case-story", caseId], result.story);
      await client.invalidateQueries({ queryKey: recordingsKey(caseId) });
      void client.invalidateQueries({ queryKey: ["survivor-case-snapshot", caseId] });
      void client.invalidateQueries({ queryKey: ["workspace-notifications"] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your transcript could not be added. Please retry."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <TranscriptReadyNotice action={<Button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={reviewId} className="h-11 w-full sm:w-auto">{open ? "Hide transcript" : "Review transcript"}</Button>} />
    {open ? <div id={reviewId} className="space-y-3 border-t border-brand-primary/20 pt-4">{recording.confidence != null ? <p className="text-xs text-brand-primary-dark">Provider confidence {recording.confidence}%</p> : null}<textarea aria-label="Review saved transcript" value={text} onChange={event => setText(event.target.value)} maxLength={30000} disabled={busy} className="max-h-64 min-h-32 w-full resize-y rounded-lg border border-border bg-card p-3 text-sm leading-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" /><Button type="button" disabled={busy || disabled || !text.trim()} loading={busy} onClick={() => void apply()}>Add to my story</Button><p className="text-xs leading-5 text-brand-primary-dark">Review and confirm your story before sharing it.</p></div> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
  </div>;
}

function RetryRecording({ recording, caseId }: { recording: SavedRecording; caseId?: string }) {
  const client = useQueryClient(); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function retry() {
    setBusy(true); setError("");
    try { await browserApiRequest(`/api/transcriptions/recordings/${recording.id}/retry`, { method: "POST", body: "{}" }); await client.invalidateQueries({ queryKey: recordingsKey(caseId) }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Please retry."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2"><p className="text-sm">{recording.message}</p>{recording.can_retry ? <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void retry()}>Retry transcription</Button> : null}{error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}</div>;
}

export function RecordingsPanel({ caseId, expectedVersion, baseText, disabled, onApplied }: {
  caseId?: string; expectedVersion?: number; baseText?: string; disabled?: boolean; onApplied?: (text: string, version: number) => void;
}) {
  const query = useQuery({ queryKey: recordingsKey(caseId), queryFn: ({ signal }) => getRecordings(caseId, signal), refetchInterval: 5000, refetchOnWindowFocus: true });
  const items = query.data?.filter(row => row.status !== "applied") ?? [];
  const readyCount = items.filter(row => row.status === "ready").length;
  return <section aria-label="Saved recordings" className="space-y-4">
    <p role="status" aria-atomic="true" className="sr-only">{readyCount ? `${readyCount} ${readyCount === 1 ? "transcript is" : "transcripts are"} ready to review.` : ""}</p>
    {items.map(recording => <div key={recording.id} className={`space-y-2 rounded-xl border p-4 sm:p-5 ${recording.status === "ready" ? "border-brand-primary/30 bg-brand-blue-surface" : "border-border bg-brand-blue-surface/30"}`}>
    {recording.status === "ready" ? caseId ? <TranscriptReview key={recording.id} recording={recording} caseId={caseId} expectedVersion={expectedVersion} baseText={baseText} disabled={disabled} onApplied={onApplied} /> : <TranscriptReadyNotice action={<Link href={recording.href} className={buttonVariants({ className: "h-11 w-full sm:w-auto" })}>Review transcript</Link>} /> : recording.status === "failed" ? <RetryRecording recording={recording} caseId={caseId} /> : <TranscriptionProgress phase={recording.status === "applied" ? "processing" : recording.status} />}
    {!caseId && recording.status !== "ready" ? <Link href={recording.href} className="text-sm font-semibold text-brand-primary underline underline-offset-4">Open saved recording</Link> : null}
  </div>)}
    {query.isError ? <p role="status" className="text-sm text-muted-foreground">Saved recording updates could not load. <button type="button" className="underline underline-offset-4" onClick={() => void query.refetch()}>Retry</button></p> : null}
  </section>;
}

function SavedAudio({ recording }: { recording: SavedRecording }) {
  const [index, setIndex] = useState(0);
  const section = recording.sections[index];
  if (!section) return null;
  return <div className="space-y-2"><audio key={section.id} controls preload="none" className="w-full" aria-label="Saved original recording" src={`/api/transcriptions/${section.id}/audio`} onEnded={() => { if (index + 1 < recording.sections.length) setIndex(index + 1); }} autoPlay={index > 0} />{recording.sections.length > 1 ? <p className="text-xs text-muted-foreground">Part {index + 1} of {recording.sections.length}</p> : null}</div>;
}
export function SavedRecordingAudio({ caseId }: { caseId: string }) {
  const query = useQuery({ queryKey: recordingsKey(caseId), queryFn: ({ signal }) => getRecordings(caseId, signal) });
  if (!query.data?.length) return null;
  return <div className="space-y-3">{query.data.map(recording => <SavedAudio key={recording.id} recording={recording} />)}</div>;
}
