"use client";

import { useLiveTimeline } from "./live-timeline-context";
import {
  ChatCircleIcon,
  InfoIcon,
  LockKeyIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";

import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

type TimelineClarificationPanelProps = {
  event: TimelineEvent;
  advisor: { name: string; initials: string };
  draft: string;
  onDraftChange: (draft: string) => void;
  onClose: () => void;
};

export function TimelineClarificationPanel({
  event,
  advisor,
  draft,
  onDraftChange,
  onClose,
}: TimelineClarificationPanelProps) {
  const live = useLiveTimeline();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function saveDraft() {
    if (live) { void live.saveDraft().then(() => setNotice("Private draft saved.")).catch(error => setNotice(error.message)); return; }
    setNotice("Draft kept in this preview. It has not been sent.");
  }

  function sendResponse(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!draft.trim()) return;
    if (live) { setBusy(true); void live.sendResponse(event.id, draft.trim()).then(() => { onDraftChange(""); setNotice("Response sent to your assigned lawyer."); }).catch(error => setNotice(error.message)).finally(() => setBusy(false)); return; }
    setNotice("Sending is not connected yet. Your response remains in this preview.");
  }

  return (
    <Card
      className="h-fit gap-0 rounded-xl px-5 py-6 shadow-none ring-border sm:px-6"
      aria-label={`Clarification for ${event.title}`}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/55 text-brand-gold-ink">
          <WarningCircleIcon
            aria-hidden="true"
            weight="fill"
            className="size-5"
          />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base font-bold leading-5">
            Respond to clarification request
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Help us add the right context to your timeline.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close event details"
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>

      <section
        aria-label="Your lawyer's request"
        className="mt-5 rounded-lg border border-brand-gold-soft/70 bg-brand-warm-surface/65 px-4 py-4"
      >
        <p className="flex items-center gap-2 font-heading text-xs font-bold">
          <ChatCircleIcon
            aria-hidden="true"
            className="size-4 text-brand-gold-ink"
          />
          Your lawyer&apos;s request
        </p>
        <p className="mt-2 pl-5 text-sm leading-5 text-foreground">
          {event.clarification?.request ?? event.advisorNote}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 pl-5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full bg-brand-blue-surface font-heading text-[10px] font-bold text-brand-primary"
          >
            {advisor.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-xs font-semibold">{advisor.name}</p>
            <p className="text-[11px] text-muted-foreground">
              Your legal advisor
            </p>
          </div>
          <time className="text-[10px] text-muted-foreground">
            {event.clarification?.askedAt}
          </time>
        </div>
      </section>

      <form onSubmit={sendResponse} className="mt-5">
        <label
          htmlFor="timeline-clarification-response"
          className="font-heading text-sm font-semibold"
        >
          Your response
        </label>
        <div className="relative mt-2">
          <Textarea
            id="timeline-clarification-response"
            value={draft}
            onChange={(change) => {
              onDraftChange(change.target.value);
              setNotice("");
            }}
            maxLength={1000}
            placeholder="Share your answer or add any relevant context..."
            className="min-h-32 resize-none pb-8"
          />
          <span className="absolute bottom-3 right-3 font-mono text-[10px] text-muted-foreground">
            {draft.length} / 1,000
          </span>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-brand-primary/10 bg-brand-blue-surface/80 px-3 py-3">
          <InfoIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-brand-primary"
          />
          <div>
            <p className="font-heading text-xs font-semibold">How this helps</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {live ? "Your response is sent to your assigned lawyer in your case conversation." : "Once sending is connected, your response can be added to this timeline item for your legal team to review."}
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-4 text-muted-foreground">
          <LockKeyIcon aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
          {live ? "Saved drafts stay private until you send them." : "This preview keeps your response on this page. It has not been shared with your legal team."}
        </p>
        {notice ? (
          <p role="status" className="mt-3 text-xs text-brand-primary">
            {notice}
          </p>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="soft-outline"
            onClick={saveDraft}
            disabled={!draft.trim() || busy}
          >
            Save draft
          </Button>
          <Button type="submit" disabled={!draft.trim() || busy}>
            Send response
          </Button>
        </div>
      </form>
    </Card>
  );
}
