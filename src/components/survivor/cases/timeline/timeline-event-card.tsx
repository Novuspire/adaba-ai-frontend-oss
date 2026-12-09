"use client";

import type { ReactNode } from "react";

import { useSortable } from "@dnd-kit/react/sortable";
import {
  CheckIcon,
  DotsThreeIcon,
  PaperclipIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";

import { TimelineDatePicker } from "@/components/survivor/cases/timeline/timeline-date-picker";
import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type TimelineEventCardProps = {
  reviewerAction?: ReactNode;
  readOnly?: boolean;
  audience?: "survivor" | "reviewer";
  event: TimelineEvent;
  index: number;
  total: number;
  isLast: boolean;
  onRespond: (event: TimelineEvent) => void;
  onEdit: (event: TimelineEvent) => void;
  onEditDate: (event: TimelineEvent, date: Date) => void;
  onMove: (id: string, direction: -1 | 1) => void;
};

function TimelineMarker({ status }: { status: TimelineEvent["status"] }) {
  if (status === "current") {
    return (
      <span
        role="img"
        aria-label="Current event"
        className="relative flex size-5 items-center justify-center rounded-full border-2 border-brand-primary bg-card"
      >
        <span className="size-2 rounded-full bg-brand-primary" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={
        status === "clarification" ? "Needs clarification" : "Completed"
      }
      className={cn(
        "flex size-5 items-center justify-center rounded-full text-white",
        status === "clarification" ? "bg-brand-gold-ink" : "bg-success",
      )}
    >
      {status === "clarification" ? (
        <span aria-hidden="true" className="text-xs font-bold">
          !
        </span>
      ) : (
        <CheckIcon aria-hidden="true" weight="bold" className="size-3" />
      )}
    </span>
  );
}

export function TimelineEventCard({
  reviewerAction,
  event,
  readOnly = false,
  audience = "survivor",
  index,
  total,
  isLast,
  onRespond,
  onEdit,
  onEditDate,
  onMove,
}: TimelineEventCardProps) {
  const needsClarification = event.status === "clarification";
  const { ref: sortableRef, isDragging } = useSortable({
    id: event.id,
    index,
    disabled: readOnly,
    transition: {
      duration: 200,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      idle: true,
    },
  });

  return (
    <li
      ref={readOnly ? undefined : sortableRef}
      tabIndex={readOnly ? undefined : 0}
      aria-label={readOnly ? event.title : `Reorder ${event.title}. Press Space or Enter to lift, arrow keys to move, and Space or Enter to drop.`}
      className={cn(
        "grid cursor-grab grid-cols-[76px_20px_minmax(0,1fr)] gap-x-3 rounded-xl outline-none active:cursor-grabbing focus-visible:ring-3 focus-visible:ring-ring/40 sm:grid-cols-[96px_20px_minmax(0,1fr)] sm:gap-x-5",
        isDragging && "relative z-10 cursor-grabbing opacity-85 shadow-lg",
      )}
    >
      <div className="pt-4 text-right font-mono text-[10px] leading-4 text-muted-foreground sm:text-xs">
        {readOnly ? <span>{event.dateLabel}</span> : <TimelineDatePicker
          dateLabel={event.dateLabel}
          eventTitle={event.title}
          onChange={(date) => onEditDate(event, date)}
        />}
      </div>
      <div
        className={cn(
          "relative flex justify-center pt-3",
          !isLast &&
            "before:absolute before:bottom-[-20px] before:top-8 before:w-px before:bg-border",
        )}
      >
        <TimelineMarker status={event.status} />
      </div>
      <Card
        className={cn(
          "mb-5 min-w-0 gap-0 rounded-xl py-4 shadow-none ring-border sm:py-5",
          needsClarification && "bg-brand-warm-surface/65 ring-brand-gold-soft",
        )}
      >
        <div className="flex flex-col items-start justify-between gap-x-3 gap-y-2 px-4 sm:flex-row sm:flex-wrap sm:px-5">
          <div className="w-full min-w-0 flex-1 sm:w-auto">
            <h3 className="font-heading text-sm font-bold text-foreground">
              {event.title}
            </h3>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {event.description}
              {event.timeReference ? <span className="mt-2 block text-xs text-muted-foreground">{event.timeReference}</span> : null}
            </p>
            {event.time || event.location ? <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-muted-foreground">
              {event.time ? <span>Time: {event.time}</span> : null}
              {event.location ? <span className="break-words">Platform / location: {event.location}</span> : null}
            </p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {needsClarification ? (
              <Badge className="border-0 bg-brand-gold/45 text-brand-gold-ink">
                Needs clarification
              </Badge>
            ) : (
              <Badge
                className={cn(
                  "border-0",
                  event.source === "survivor"
                    ? "bg-brand-blue-surface text-brand-primary"
                    : "bg-success/10 text-success",
                )}
              >
                {event.source === "survivor"
                  ? audience === "reviewer" ? "Reported by the survivor" : readOnly ? "Reported by you" : "Updated by you"
                  : audience === "reviewer" ? "Generated from the survivor’s story" : "Generated from your story"}
              </Badge>
            )}
            {!readOnly ? <Popover>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`More options for ${event.title}`}
                  />
                }
              >
                <DotsThreeIcon aria-hidden="true" className="size-5" />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-44">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  disabled={index === 0}
                  onClick={() => onMove(event.id, -1)}
                >
                  Move up
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  disabled={index === total - 1}
                  onClick={() => onMove(event.id, 1)}
                >
                  Move down
                </Button>
                {needsClarification ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => onRespond(event)}
                  >
                    Respond
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => onEdit(event)}
                >
                  Correct event
                </Button>
              </PopoverContent>
            </Popover> : null}
          </div>
        </div>
        {event.advisorNote ? (
          <p className="mt-4 flex items-start gap-2 px-4 text-sm leading-5 text-brand-gold-ink sm:px-5">
            <WarningCircleIcon
              aria-hidden="true"
              weight="fill"
              className="mt-0.5 size-4 shrink-0"
            />
            {event.advisorNote}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-4 sm:px-5">
          <div className="flex flex-wrap gap-2">
            {event.attachments.map((name) => (
              <span
                key={name}
                className="inline-flex min-h-6 max-w-full items-center gap-1 rounded-md border bg-muted/35 px-2 text-xs text-foreground"
              >
                <PaperclipIcon aria-hidden="true" className="size-3 shrink-0" />
                <span className="truncate">{name}</span>
              </span>
            ))}
            {event.linkedEvidenceCount ? (
              <span className="inline-flex min-h-6 items-center gap-1 rounded-md border bg-muted/35 px-2 text-xs text-foreground">
                <PaperclipIcon aria-hidden="true" className="size-3" />
                {event.linkedEvidenceCount} linked evidence{" "}
                {event.linkedEvidenceCount === 1 ? "item" : "items"}
              </span>
            ) : null}
          </div>
          {audience === "reviewer" ? reviewerAction : null}
          {audience === "survivor" ? <Button
            type="button"
            variant="soft-outline"
            size="sm"
            onClick={() =>
              needsClarification ? onRespond(event) : onEdit(event)
            }
          >
            {readOnly ? "Send a correction" : needsClarification ? "Respond" : "Correct event"}
          </Button> : null}
        </div>
      </Card>
    </li>
  );
}
