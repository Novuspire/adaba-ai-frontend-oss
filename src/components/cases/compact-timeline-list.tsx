"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { GripVertical, X } from "lucide-react";
import type { ChronologyEvent } from "@/features/timeline/schema";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

function EventRow({ event, index, disabled, onChange, onRemove }: { event: ChronologyEvent; index: number; disabled: boolean; onChange: (event: ChronologyEvent) => void; onRemove: () => void }) {
  const { ref, handleRef, isDragging } = useSortable({ id: event.id, index, disabled });
  return <li ref={ref} className={`flex items-start gap-3 rounded-xl border border-border bg-card p-3 sm:p-4 ${isDragging ? "relative z-10 opacity-90" : ""}`}>
    <button ref={handleRef} type="button" disabled={disabled} aria-label={`Move event ${index + 1}. Use Space to pick up, arrow keys to move, and Space to drop.`} className="mt-1 flex size-9 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"><GripVertical aria-hidden className="size-4" /></button>
    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
      <Textarea aria-label={`What happened, event ${index + 1}`} value={event.text} maxLength={4000} disabled={disabled} placeholder="What happened?" className="min-h-10 resize-none border-transparent bg-transparent px-0 py-2 shadow-none field-sizing-content" onChange={e => onChange({ ...event, text: e.target.value, source: "survivor" })} />
      <Input aria-label={`When, event ${index + 1} (optional)`} placeholder="When? (optional)" value={event.reported_time ?? ""} disabled={disabled} maxLength={200} onChange={e => onChange({ ...event, reported_time: e.target.value || null, date_start: null, date_end: null, time_precision: "unknown", source: "survivor" })} />
    </div>
    <Button variant="ghost" size="icon" aria-label={`Remove event ${index + 1}`} disabled={disabled} onClick={onRemove}><X className="size-4" aria-hidden /></Button>
  </li>;
}

export function CompactTimelineList({ events, disabled, onChange }: { events: ChronologyEvent[]; disabled: boolean; onChange: (events: ChronologyEvent[]) => void }) {
  return <DragDropProvider onDragEnd={event => {
    if (disabled || event.canceled) return;
    const source = event.operation.source;
    if (!isSortable(source) || source.initialIndex === source.index) return;
    const next = [...events];
    const [moved] = next.splice(source.initialIndex, 1);
    next.splice(source.index, 0, moved);
    onChange(next);
  }}><ol aria-label="Your timeline" className="space-y-3">{events.map((event, index) => <EventRow key={event.id} event={event} index={index} disabled={disabled} onChange={updated => onChange(events.map(item => item.id === event.id ? updated : item))} onRemove={() => onChange(events.filter(item => item.id !== event.id))} />)}</ol></DragDropProvider>;
}
