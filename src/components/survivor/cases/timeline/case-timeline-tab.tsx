"use client";

import { useLiveTimeline } from "./live-timeline-context";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import { InfoIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { format } from "date-fns";
import { useState, type Dispatch, type SetStateAction } from "react";

import { TimelineEventCard } from "@/components/survivor/cases/timeline/timeline-event-card";
import { TimelineClarificationPanel } from "@/components/survivor/cases/timeline/timeline-clarification-panel";
import { TimelineEventDialog } from "@/components/survivor/cases/timeline/timeline-event-dialog";
import { TimelineHelpPanel } from "@/components/survivor/cases/timeline/timeline-help-panel";
import { TimelineMissingIncidentPanel } from "@/components/survivor/cases/timeline/timeline-missing-incident-panel";
import { reorderTimeline } from "@/components/survivor/cases/timeline/reorder-timeline";
import {
  emptyMissingIncidentDraft,
  type MissingIncidentDraft,
  type TimelineEvent,
  type TimelineEventDetails,
} from "@/components/survivor/cases/timeline/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type CaseTimelineTabProps = {
  caseNumber: string;
  advisor: { name: string; initials: string };
  events: TimelineEvent[];
  onEventsChange: Dispatch<SetStateAction<TimelineEvent[]>>;
  responseDrafts: Record<string, string>;
  onResponseDraftsChange: Dispatch<SetStateAction<Record<string, string>>>;
  missingIncidentDraft: MissingIncidentDraft;
  onMissingIncidentDraftChange: Dispatch<SetStateAction<MissingIncidentDraft>>;
};

export function CaseTimelineTab({
  caseNumber,
  advisor,
  events,
  onEventsChange,
  responseDrafts,
  onResponseDraftsChange,
  missingIncidentDraft,
  onMissingIncidentDraftChange,
}: CaseTimelineTabProps) {
  const live = useLiveTimeline();
  const [showIntroduction, setShowIntroduction] = useState(true);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [respondingEventId, setRespondingEventId] = useState<string | null>(
    null,
  );
  const [addingIncident, setAddingIncident] = useState(false);
  const respondingEvent = events.find(
    (event) => event.id === respondingEventId,
  );

  function openEditor(event: TimelineEvent | null) {
    live?.beginEdit?.();
    setEditingEvent(event);
    setDialogOpen(true);
  }

  function updateEventDate(id: string, date: Date) {
    onEventsChange((current) =>
      current.map((event) =>
        event.id === id
          ? { ...event, dateLabel: format(date, "dd MMM yyyy"), source: "survivor" }
          : event,
      ),
    );
  }

  function saveEvent(details: TimelineEventDetails) {
    if (editingEvent) {
      onEventsChange((current) =>
        current.map((event) =>
          event.id === editingEvent.id
            ? {
                ...event,
                ...details,
                evidenceIds: live ? live.existingEvidence.filter(item => details.attachments.includes(item.label) || (item.link && details.evidenceLinks?.includes(item.link))).map(item => item.id) : event.evidenceIds,
                source: "survivor",
              }
            : event,
        ),
      );
    } else {
      onEventsChange((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          ...details,
          status: "complete",
          source: "survivor",
        },
      ]);
    }
    setDialogOpen(false);
  }

  function addMissingIncident() {
    const draft = missingIncidentDraft;
    const selectedEvidence = live?.existingEvidence.find(item => item.id === draft.existingEvidence);
    if (
      !draft.approximateDate.trim() ||
      !draft.title.trim() ||
      !draft.description.trim()
    )
      return;
    onEventsChange((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        dateLabel: draft.approximateDate.trim(),
        title: draft.title.trim(),
        description: draft.description.trim(),
        time: draft.time,
        location: draft.platform,
        status: "complete",
        source: "survivor",
        attachments: [...new Set([...draft.attachments, ...(selectedEvidence && !selectedEvidence.link ? [selectedEvidence.label] : [])])],
        evidenceLinks: selectedEvidence?.link ? [selectedEvidence.link] : [],
        linkedEvidenceCount: draft.existingEvidence ? 1 : undefined,
        evidenceIds: draft.existingEvidence ? [draft.existingEvidence] : [],
      },
    ]);
    onMissingIncidentDraftChange(emptyMissingIncidentDraft);
    setAddingIncident(false);
  }

  function moveEvent(id: string, direction: -1 | 1) {
    onEventsChange((current) => {
      const from = current.findIndex((event) => event.id === id);
      return reorderTimeline(current, from, from + direction);
    });
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.87fr)]">
      <Card className="gap-0 rounded-xl px-5 py-6 shadow-none ring-border sm:px-6 sm:py-7">
        {showIntroduction ? (
          <div className="flex items-start gap-3 rounded-lg border border-brand-primary/10 bg-brand-blue-surface/80 px-4 py-4 sm:px-5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
              <InfoIcon aria-hidden="true" weight="bold" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-sm font-bold">
                {live ? "Review the timeline of your report." : "Justice Intake created this timeline from your report and evidence."}
              </p>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                You can correct anything that is wrong or add anything
                that&apos;s missing. Your story matters, and you&apos;re in
                control. Drag events to rearrange their order.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss timeline introduction"
              onClick={() => setShowIntroduction(false)}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {events.length ? (
          <DragDropProvider
            onDragEnd={(dragEvent) => {
              if (dragEvent.canceled) return;
              const source = dragEvent.operation.source;
              if (isSortable(source) && source.initialIndex !== source.index) {
                onEventsChange((current) =>
                  reorderTimeline(current, source.initialIndex, source.index),
                );
              }
            }}
          >
            <ol
              aria-label={`Events for case ${caseNumber}`}
              className="mt-6 space-y-0 sm:mt-7"
            >
              {events.map((event, index) => (
                <TimelineEventCard
                  key={event.id}
                  readOnly={Boolean(live && !live.canEdit)}
                  event={event}
                  index={index}
                  total={events.length}
                  isLast={index === events.length - 1}
                  onRespond={(event) => setRespondingEventId(event.id)}
                  onEdit={openEditor}
                  onEditDate={(event, date) => updateEventDate(event.id, date)}
                  onMove={moveEvent}
                />
              ))}
            </ol>
          </DragDropProvider>
        ) : (
          <div className="my-10 rounded-lg border border-dashed px-5 py-10 text-center">
            <h2 className="font-heading text-base font-semibold">
              No timeline events yet
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Add an incident to start your timeline.
            </p>
          </div>
        )}

        {addingIncident ? (
          <button
            type="button"
            onClick={() => setAddingIncident(true)}
            className="ml-[108px] mt-1 flex w-[calc(100%-108px)] items-center gap-3 rounded-xl border border-dashed border-brand-primary/35 bg-brand-blue-surface/45 px-4 py-5 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:ml-[136px] sm:w-[calc(100%-136px)]"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white">
              <PlusIcon aria-hidden="true" />
            </span>
            <span>
              <strong className="block font-heading text-sm">
                Add missing incident
              </strong>
              <span className="mt-1 block text-xs text-muted-foreground">
                Include any other events, even if dates are approximate.
              </span>
            </span>
          </button>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => {
              setAddingIncident(true);
              setRespondingEventId(null);
            }}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Add missing incident
          </Button>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Don&apos;t see something here? Add it to keep your timeline
            complete.
          </p>
        </div>
      </Card>
      {addingIncident ? (
        <TimelineMissingIncidentPanel
          caseNumber={caseNumber}
          draft={missingIncidentDraft}
          onDraftChange={onMissingIncidentDraftChange}
          onClose={() => setAddingIncident(false)}
          onAdd={addMissingIncident}
        />
      ) : respondingEvent ? (
        <TimelineClarificationPanel
          key={respondingEvent.id}
          event={respondingEvent}
          advisor={advisor}
          draft={responseDrafts[respondingEvent.id] ?? ""}
          onDraftChange={(draft) =>
            onResponseDraftsChange((current) => ({
              ...current,
              [respondingEvent.id]: draft,
            }))
          }
          onClose={() => setRespondingEventId(null)}
        />
      ) : (
        <TimelineHelpPanel />
      )}
      {dialogOpen ? (
        <TimelineEventDialog
          event={editingEvent}
          open
          onOpenChange={(open) => { setDialogOpen(open); if(!open)live?.cancelEdit?.(); }}
          onSave={saveEvent}
        />
      ) : null}
    </div>
  );
}
