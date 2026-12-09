"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareText } from "lucide-react";
import { fetchCaseThread, sendCaseMessage } from "@/features/case-messaging/api";
import type { ChronologyEvent } from "@/features/timeline/schema";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function TimelineEventClarification({ caseId, event, version, assessmentId }: { caseId: string; event: ChronologyEvent; version: number; assessmentId: string | null }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const retry = useRef<{ question: string; id: string } | null>(null);
  const client = useQueryClient();
  const thread = useQuery({ queryKey: ["case-communication", caseId], queryFn: ({ signal }) => fetchCaseThread(caseId, signal), enabled: open });
  async function send() {
    const content = question.trim();
    if (!content || !thread.data?.can_send || sending) return;
    if (retry.current?.question !== content) retry.current = { question: content, id: crypto.randomUUID() };
    setSending(true); setNotice("");
    try {
      await sendCaseMessage(caseId, { content, kind: "clarification", request_id: retry.current.id,
        assignment_token: thread.data.assignment_token, timeline_version: version,
        timeline_event_id: event.id, assessment_id: assessmentId });
      await client.invalidateQueries({ queryKey: ["case-communication", caseId] });
      retry.current = null; setQuestion(""); setOpen(false);
      setNotice("Clarification sent. The survivor can reply in case messages.");
    } catch (failure) { setNotice(failure instanceof Error ? failure.message : "Request not sent. Please retry."); }
    finally { setSending(false); }
  }
  return <>
    <Button size="sm" variant="soft-outline" aria-label={`Request clarification about ${event.title || event.text}`} onClick={() => { setOpen(true); setNotice(""); }}><MessageSquareText aria-hidden="true" className="size-4" />Request clarification</Button>
    {!open && notice ? <p role="status" className="text-sm text-brand-primary">{notice}</p> : null}
    <Dialog open={open} onOpenChange={value => { if (!sending) setOpen(value); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader><DialogTitle>Request timeline clarification</DialogTitle><DialogDescription>Your question and this event will appear in case messages.</DialogDescription></DialogHeader>
        <blockquote className="space-y-2 rounded-lg border border-border bg-brand-blue-surface/40 p-4 text-sm"><p className="font-semibold">{event.title || "Reported event"} · {event.reported_time || "Date not specified"}</p><p className="whitespace-pre-wrap break-words">{event.text}</p></blockquote>
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); void send(); }}>
          <label className="block space-y-2 text-sm"><span>What would you like the survivor to clarify?</span><Textarea required maxLength={1000} value={question} disabled={sending} onChange={e => setQuestion(e.target.value)} /></label>
          {thread.isError ? <div role="alert" className="space-y-2 text-sm"><p>Messaging could not be loaded.</p><Button type="button" size="sm" variant="outline" onClick={() => void thread.refetch()}>Retry messaging</Button></div> : thread.data?.reason ? <p role="status" className="text-sm">{thread.data.reason}</p> : null}
          {notice ? <p role="status" className="text-sm">{notice}</p> : null}
          <div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="outline" disabled={sending} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={sending || thread.isFetching || !thread.data?.can_send || !question.trim()}>{sending ? "Sending…" : "Send clarification request"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}
