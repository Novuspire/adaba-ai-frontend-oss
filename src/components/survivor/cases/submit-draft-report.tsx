"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { browserApiRequest } from "@/lib/api/browser";
import { storySchema } from "@/features/story/schema";
import { postCaseSubmission } from "@/features/cases/api";
import type { z } from "zod";

export function SubmitDraftReport({ caseId, disabled = false }: { caseId: string; disabled?: boolean }) {
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState<z.infer<typeof storySchema> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const text = story?.pending_text ?? story?.current_text ?? "";
  async function review() {
    setOpen(true); setBusy(true); setStory(null); setError("");
    try { setStory(storySchema.parse(await browserApiRequest(`/api/cases/${caseId}/story`))); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Your story could not be loaded. Try again."); }
    finally { setBusy(false); }
  }
  async function submit() {
    if (!story || !text.trim() || busy) return;
    setBusy(true); setError("");
    try {
      // The exact saved version shown in this review must be confirmed first.
      const confirmed = storySchema.parse(await browserApiRequest(`/api/cases/${caseId}/story`, { method: "PUT", body: JSON.stringify({ expected_version: story.version, text: text.trim(), kind: "correction", confirm: true }) }));
      setStory(confirmed);
      await postCaseSubmission(caseId);
      await client.invalidateQueries({ queryKey: ["case-story", caseId] });
      await client.invalidateQueries({ queryKey: ["survivor-case-snapshot", caseId] });
      setOpen(false);
      router.push(`/survivor/cases/${caseId}`);
      router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Your report could not be submitted. Your draft is saved."); }
    finally { setBusy(false); }
  }
  return <>
    <Button disabled={disabled} onClick={() => void review()}>Submit report</Button>
    <Dialog open={open} onOpenChange={next => { if (!busy) setOpen(next); }}>
      <DialogContent className="sm:max-w-xl" showCloseButton={!busy}>
        <DialogHeader><DialogTitle>Ready to send your report?</DialogTitle><DialogDescription>Your organization will receive it for review and lawyer assignment. You can add more to your story later. Evidence is optional.</DialogDescription></DialogHeader>
        {busy && !story ? <p role="status" className="text-sm">Loading your saved story…</p> : story ? <p className="max-h-64 overflow-y-auto whitespace-pre-wrap text-sm leading-6" aria-label="Story to submit" tabIndex={0}>{text || "Add your story before submitting."}</p> : null}
        {error ? <div role="alert" className="text-sm text-destructive">{error}</div> : null}
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Keep as draft</Button>{!story && !busy ? <Button onClick={() => void review()}>Try again</Button> : <Button disabled={busy || !story || !text.trim()} loading={busy && Boolean(story)} loadingText="Submitting…" onClick={() => void submit()}>Confirm and submit</Button>}</div>
      </DialogContent>
    </Dialog>
  </>;
}
