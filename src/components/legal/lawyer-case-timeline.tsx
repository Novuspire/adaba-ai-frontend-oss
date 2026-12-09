"use client";

import { CaseChronology } from "@/components/cases/case-chronology";
import { useState, useRef, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sendCaseMessage } from "@/features/case-messaging/api";
import { Check, Clock3, MessageSquareText, Paperclip } from "lucide-react";

import type { LawyerCaseRecord } from "@/components/legal/lawyer-cases-data";
import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

function EventMarker({ event }: { event: TimelineEvent }) {
  if (event.status === "current") {
    return (
      <span aria-label="Current event" className="relative flex size-5 items-center justify-center rounded-full border-2 border-brand-primary bg-card">
        <span className="size-2 rounded-full bg-brand-primary" />
      </span>
    );
  }

  return (
    <span
      aria-label={event.status === "clarification" ? "Clarification requested" : "Recorded event"}
      className={`flex size-5 items-center justify-center rounded-full text-white ${event.status === "clarification" ? "bg-brand-gold-ink" : "bg-success"}`}
    >
      {event.status === "clarification" ? <span aria-hidden="true" className="text-xs font-bold">!</span> : <Check aria-hidden="true" className="size-3" />}
    </span>
  );
}

export function LawyerCaseTimeline({ caseItem }: { caseItem: LawyerCaseRecord }) {
  const events = caseItem.timeline ?? [];
  const [requestingEvent, setRequestingEvent] = useState<TimelineEvent | null>(null);
  const [requestDraft, setRequestDraft] = useState("");
  const [notice, setNotice] = useState("");


  const client = useQueryClient();
  const [sending, setSending] = useState(false);
  const retry = useRef<{ content: string; event: string; id: string } | null>(null);
  async function prepareRequest(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!requestDraft.trim() || !requestingEvent || !caseItem.id || sending) return;
    const content = requestDraft.trim();
    if (retry.current?.content !== content || retry.current?.event !== requestingEvent.id) retry.current = { content, event: requestingEvent.id, id: crypto.randomUUID() };
    setSending(true); setNotice("");
    try {
      await sendCaseMessage(caseItem.id, { content, request_id: retry.current!.id, kind: "clarification", assignment_token: `${caseItem.id}:${caseItem.detail?.case.assigned_lawyer_id}:${caseItem.detail?.assignment_revision ?? "initial"}`, assessment_id: caseItem.detail?.assessment.assessment?.id, event_index: Number(requestingEvent.id) });
      await client.invalidateQueries({ queryKey: ["case-communication", caseItem.id] });
      setNotice("Clarification request sent. The survivor can reply in case messages.");
      setRequestDraft(""); retry.current = null;
    } catch (failure) { setNotice(failure instanceof Error ? failure.message : "Request not sent. Please retry."); }
    finally { setSending(false); }
  }

  return (
    <section aria-labelledby="lawyer-timeline-title" className="dashboard-typography grid min-w-0 content-start gap-3">
      {caseItem.id ? <Card className="border-border p-4 shadow-none ring-0 sm:p-5"><CaseChronology key={caseItem.id} caseId={caseItem.id} readOnly allowClarification /></Card> : null}
      <Card className="border-border p-4 shadow-none ring-0 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="lawyer-timeline-title" className="dashboard-type-card-title font-heading font-bold text-foreground">Original AI timeline</h2>
            {events.length ? <p className="dashboard-type-data mt-1 max-w-[68ch] leading-5 text-muted-foreground">
              AI draft for review. Check the events and keep the survivor’s original date wording.
            </p> : null}
          </div>
          <Badge variant="outline" className="dashboard-type-meta h-7 gap-1.5 border-border bg-card px-2.5 font-medium text-muted-foreground">
            <Clock3 aria-hidden="true" className="size-3.5" /> {events.length} {events.length === 1 ? "event" : "events"}
          </Badge>
        </div>

        {events.length ? (
          <ol aria-label={`Timeline for case ${caseItem.caseNumber}`} className="mt-5">
            {events.map((event, index) => (
              <li key={event.id} className="grid grid-cols-[78px_20px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[98px_20px_minmax(0,1fr)] sm:gap-x-5">
                <time className="dashboard-type-meta pt-4 text-right font-mono leading-4 text-muted-foreground">{event.dateLabel}</time>
                <div className="relative flex justify-center pt-3">
                  <EventMarker event={event} />
                  {index < events.length - 1 ? <span aria-hidden="true" className="absolute bottom-[-1px] top-8 w-px bg-border" /> : null}
                </div>
                <Card className={`mb-4 gap-0 border-border p-4 shadow-none ring-0 sm:p-5 ${event.status === "clarification" ? "bg-brand-warm-surface/45" : "bg-card"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="dashboard-type-data font-heading font-bold text-foreground">{event.title}</h3>
                      <p className="dashboard-type-data mt-1 leading-5 text-muted-foreground">{event.description}</p>
                    </div>
                    <Badge className={`dashboard-type-meta h-6 shrink-0 border-0 px-2 font-medium ${event.status === "clarification" ? "bg-brand-gold/45 text-brand-gold-ink" : event.source === "survivor" ? "bg-brand-blue-surface text-brand-primary" : "bg-success/10 text-success"}`}>
                      {event.status === "clarification" ? "Clarification requested" : event.source === "survivor" ? "Added by survivor" : "From report"}
                    </Badge>
                  </div>
                  {event.clarification?.request || event.advisorNote ? (
                    <div className="mt-3 rounded-md border border-brand-gold-soft/65 bg-brand-warm-surface/70 px-3 py-2.5">
                      <p className="dashboard-type-meta font-semibold text-foreground">Advisor request</p>
                      <p className="dashboard-type-data mt-1 leading-5 text-muted-foreground">{event.clarification?.request ?? event.advisorNote}</p>
                    </div>
                  ) : null}
                  {event.attachments.length || event.linkedEvidenceCount ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {event.attachments.map((attachment) => (
                        <span key={attachment} className="dashboard-type-meta inline-flex min-h-7 items-center gap-1.5 rounded-md border border-border bg-muted/35 px-2 text-foreground">
                          <Paperclip aria-hidden="true" className="size-3" />{attachment}
                        </span>
                      ))}
                      {event.linkedEvidenceCount ? <span className="dashboard-type-meta inline-flex min-h-7 items-center gap-1.5 rounded-md border border-border bg-muted/35 px-2 text-foreground"><Paperclip aria-hidden="true" className="size-3" />{event.linkedEvidenceCount} linked evidence {event.linkedEvidenceCount === 1 ? "item" : "items"}</span> : null}
                    </div>
                  ) : null}
                  <div className="mt-3 flex justify-end border-t border-border/70 pt-3">
                    <Button type="button" variant="soft-outline" size="sm" disabled={caseItem.detail?.closed || sending} onClick={() => { setRequestingEvent(event); setRequestDraft(""); setNotice(""); }} className="dashboard-type-meta h-9 bg-card">
                      <MessageSquareText aria-hidden="true" /> Request clarification
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        ) : (
          <p className="dashboard-type-data text-muted-foreground">No AI events to review.</p>
        )}
      </Card>

      <Dialog
        open={Boolean(requestingEvent)}
        onOpenChange={(open) => {
          if (!open) {
            setRequestingEvent(null);
            setRequestDraft("");
            setNotice("");
          }
        }}
      >
        {requestingEvent ? (
          <DialogContent className="dashboard-typography max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-[520px] sm:p-6">
            <DialogHeader>
              <DialogTitle className="dashboard-type-card-title font-bold text-foreground">Request clarification</DialogTitle>
              <DialogDescription className="dashboard-type-data leading-5">
                Ask the survivor a specific question about this timeline event.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-border bg-muted/35 px-4 py-3">
              <p className="dashboard-type-label font-heading font-semibold text-foreground">{requestingEvent.title}</p>
              <p className="dashboard-type-meta mt-1 font-mono text-muted-foreground">Case #{caseItem.caseNumber} · {requestingEvent.dateLabel}</p>
              <p className="dashboard-type-data mt-2 leading-5 text-muted-foreground">{requestingEvent.description}</p>
            </div>

            <form onSubmit={prepareRequest} className="grid gap-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="lawyer-timeline-request" className="dashboard-type-label font-medium text-foreground">
                    What would you like the survivor to clarify?
                  </FieldLabel>
                  <Textarea
                    id="lawyer-timeline-request"
                    value={requestDraft}
                    onChange={(event) => { setRequestDraft(event.target.value); setNotice(""); }}
                    maxLength={1000}
                    placeholder="Write a specific, respectful question…"
                    className="min-h-28 resize-y bg-card"
                    required
                  />
                  <FieldDescription className="dashboard-type-meta">
                    The survivor will receive this question with the reported event in case messages.
                  </FieldDescription>
                </Field>
              </FieldGroup>
              {notice ? <p role="status" className="dashboard-type-meta text-brand-gold-ink">{notice}</p> : null}
              <DialogFooter className="mt-1 sm:flex-row sm:justify-end">
                <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
                <Button type="submit" disabled={!requestDraft.trim() || sending}>{sending ? "Sending…" : "Send clarification request"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>
    </section>
  );
}
