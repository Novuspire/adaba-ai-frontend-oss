"use client";

import { useLiveTimeline } from "./live-timeline-context";
import { InfoIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";

import { TimelineEvidencePicker } from "@/components/survivor/cases/timeline/timeline-evidence-picker";
import type {
  TimelineEvent,
  TimelineEventDetails,
} from "@/components/survivor/cases/timeline/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type TimelineEventDialogProps = {
  event: TimelineEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (details: TimelineEventDetails) => void;
};

export function TimelineEventDialog({
  event,
  open,
  onOpenChange,
  onSave,
}: TimelineEventDialogProps) {
  const live = useLiveTimeline();
  const [title, setTitle] = useState(event?.title ?? "");
  const [dateLabel, setDateLabel] = useState(event?.dateLabel ?? "");
  const [time, setTime] = useState(event?.time ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [attachments, setAttachments] = useState(event?.attachments ?? []);
  const [evidenceLinks, setEvidenceLinks] = useState(
    event?.evidenceLinks ?? [],
  );
  const evidenceRequired = false;
  const valid =
    title.trim() &&
    dateLabel.trim() &&
    description.trim() &&
    (!evidenceRequired || attachments.length + evidenceLinks.length > 0);

  function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!valid) return;
    onSave({
      title: title.trim(),
      dateLabel: dateLabel.trim(),
      time: time.trim(),
      location: location.trim(),
      description: description.trim(),
      attachments,
      evidenceLinks,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="bg-brand-primary-dark/80"
        className="max-h-[90dvh] overflow-y-auto sm:max-w-[520px]"
      >
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {event ? "Correct timeline event" : "Add missing incident"}
          </DialogTitle>
          <DialogDescription>
            {event
              ? "Update the details below, then save or confirm your timeline to keep the correction."
              : "Add what happened in your own words, then save or confirm your timeline."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5 font-heading text-xs font-semibold">
            Event title / summary <span className="text-brand-gold-ink">*</span>
            <Input
              value={title}
              onChange={(change) => setTitle(change.target.value)}
              required
              maxLength={100}
            />
            <span className="block text-right font-mono text-[10px] font-normal text-muted-foreground">
              {title.length}/100
            </span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 font-heading text-xs font-semibold">
              Date <span className="text-brand-gold-ink">*</span>
              <Input
                value={dateLabel}
                onChange={(change) => setDateLabel(change.target.value)}
                placeholder="e.g. Feb 2026"
                required
                maxLength={80}
              />
            </label>
            <label className="block space-y-1.5 font-heading text-xs font-semibold">
              Time (optional)
              <Input
                type="time"
                value={time}
                onChange={(change) => setTime(change.target.value)}
              />
            </label>
          </div>
          <label className="block space-y-1.5 font-heading text-xs font-semibold">
            Platform / location (optional)
            <Input
              value={location}
              onChange={(change) => setLocation(change.target.value)}
              placeholder="e.g. Workplace, office, Slack"
              maxLength={160}
            />
          </label>
          <label className="block space-y-1.5 font-heading text-xs font-semibold">
            Description / context <span className="text-brand-gold-ink">*</span>
            <Textarea
              value={description}
              onChange={(change) => setDescription(change.target.value)}
              required
              maxLength={1000}
              className="min-h-28 resize-y"
            />
            <span className="block text-right font-mono text-[10px] font-normal text-muted-foreground">
              {description.length}/1,000
            </span>
          </label>
          <TimelineEvidencePicker
            attachments={attachments}
            links={evidenceLinks}
            onAttachmentsChange={setAttachments}
            onLinksChange={setEvidenceLinks}
          />
          <div className="flex items-start gap-2 rounded-lg border border-brand-primary/10 bg-brand-blue-surface/80 px-3 py-3">
            <InfoIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-brand-primary"
            />
            <p className="text-xs leading-5 text-muted-foreground">
              {live ? "Save your timeline after making corrections. Earlier confirmed versions are preserved." : "Your changes update this timeline preview only. You can continue editing at any time."}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 border-t pt-4">
            <Button
              type="button"
              variant="soft-outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!valid}>
              {event ? "Save correction" : "Add incident"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
