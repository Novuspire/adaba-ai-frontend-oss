"use client";
import { useWizardAutosave, useWizardValue } from "@/components/survivor/report/wizard-draft";
import { TimelineEventClarification } from "@/components/legal/timeline-event-clarification";
import { CompactTimelineList } from "./compact-timeline-list";
import { TimelineAISuggestions } from "./timeline-ai-suggestions";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DragDropProvider } from "@dnd-kit/react";
import { chronologySchema, type ChronologyEvent } from "@/features/timeline/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { TimelineEventCard } from "@/components/survivor/cases/timeline/timeline-event-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const labels = { ai_draft: "AI draft · awaiting your review", not_ready: "Add events when you are ready", private_draft: "Private draft · only you can see these changes", survivor_edited: "Survivor corrections · awaiting confirmation", survivor_confirmed: "Confirmed by the survivor" };
export function CaseChronology({ caseId, readOnly = false, allowClarification = false, wizard = false, onContinue, onExit, onDirtyChange }: { caseId: string; readOnly?: boolean; allowClarification?: boolean; wizard?: boolean; onContinue?: () => void; onExit?: () => void; onDirtyChange?: (dirty: boolean) => void }) {
  const client = useQueryClient();
  const queryKey = ["case-chronology", caseId];
  const query = useQuery({ queryKey, queryFn: async ({ signal }) => chronologySchema.parse(await browserApiRequest(`/api/cases/${caseId}/timeline`, { signal })), refetchOnWindowFocus: false });
  const [draft, setDraft] = useWizardValue<ChronologyEvent[] | null>(`timeline:${caseId}`, () => null);
  const draftRef=useRef(draft);
  const [base, setBase] = useWizardValue<{version:number;assessment_id:string|null;story_version?:number}|null>(`timeline-base:${caseId}`,()=>null);
  const versionRef=useRef(base);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => { onDirtyChange?.(draft !== null); return () => onDirtyChange?.(false); }, [draft, onDirtyChange]);
  useEffect(() => {
    if (!draft) return;
    const prevent = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [draft]);
  const data = query.data;
  const editable = Boolean(data?.can_edit && !readOnly);
  function edit(events: ChronologyEvent[]) {
    if (!data) return;
    if (!base) setBase({ version: data.version, assessment_id: data.assessment_id, story_version: data.story_version });
    draftRef.current=events; setDraft(events); setNotice("");
  }
  async function save(confirm: boolean, after?: () => void, privateDraft = false, deferred = false, background = false) {
    if (!data || (saving && !background)) return;
    const savedEvents = wizard ? (draft ?? data.events).filter(event => event.text.trim()) : draft ?? data.events;
    if (background && (draft ?? []).some(event => !event.text.trim() && event.reported_time)) throw new Error("Add a description to save this moment. Your date is still here.");
    if (!background) setSaving(true); setNotice("");
    try {
      const result = chronologySchema.parse(await browserApiRequest(`/api/cases/${caseId}/timeline`, { method: "PUT", body: JSON.stringify({ editor_state: { ...data.editor_state, deferred: deferred || (wizard && !savedEvents.length) }, expected_story_version: (versionRef.current ?? base ?? data).story_version, expected_version: (versionRef.current ?? base ?? data).version, assessment_id: (versionRef.current ?? base ?? data).assessment_id, status: privateDraft || (wizard && !savedEvents.length) ? "private_draft" : confirm ? "survivor_confirmed" : "survivor_edited", events: savedEvents }) }));
      client.setQueryData(queryKey, result); void client.invalidateQueries({ queryKey: ["pending-report-tasks"] });
      versionRef.current={version:result.version,assessment_id:result.assessment_id,story_version:result.story_version};
      if (draftRef.current === draft) { draftRef.current=null; setDraft(null); setBase(null); } else {setBase(versionRef.current);}
      if (!background) setNotice(privateDraft ? "Your private draft has been saved." : confirm ? "Your timeline has been confirmed." : "Your corrections have been saved.");
      after?.();
    } catch (error) { if (background) throw error; setNotice(error instanceof Error ? error.message : "Timeline could not be saved. Please retry."); }
    finally { if (!background) setSaving(false); }
  }
  const autosave=useWizardAutosave({revision:JSON.stringify(draft ?? []),initialSavedRevision:"[]",enabled:wizard && draft !== null,
    save:async()=>{if(draft !== null && (draft.length === 0 || draft.some(event=>event.text.trim() || event.reported_time))) await save(false,undefined,true,false,true);}});
  async function continueAfterSave(confirm:boolean,after?:()=>void,privateDraft=false,deferred=false) {
    setSaving(true);
    try { await autosave.flush(); await save(confirm,after,privateDraft,deferred); } catch {} finally {setSaving(false);}
  }
  if (query.isPending) return <p role="status" className="py-6 text-sm text-muted-foreground">Loading timeline…</p>;
  if (query.isError || !data) return <div role="alert" className="space-y-3 py-4"><p>Timeline could not be loaded.</p><Button variant="outline" onClick={() => void query.refetch()}>Retry</Button></div>;
  const events = draft ?? data.events;
  const reviewerStatus = data.status === "not_ready" ? "No shared events yet." : data.status === "ai_draft" ? "AI draft · Check dates and order" : labels[data.status];
  return <section aria-label="Shared case timeline" className="min-w-0 space-y-4">
    {!wizard && <div className="rounded-lg border border-brand-primary/10 bg-brand-blue-surface/80 p-4">
      <h2 className="font-heading text-sm font-bold">Case timeline</h2>
      <p className="mt-1 text-sm">{data.needs_review ? (readOnly ? "The story changed. Review the timeline again." : "Your story changed. Please check this timeline again.") : readOnly ? reviewerStatus : labels[data.status]}</p>
      {(!readOnly || events.length > 0) && <p className="mt-2 max-w-[68ch] text-sm text-brand-primary-dark">Ordering confidence: {data.ordering_confidence === "human_reviewed" ? "survivor confirmed" : data.ordering_confidence}. {data.ordering_reason}</p>}
      {draft ? <p className="mt-2 text-sm font-semibold">Unsaved corrections. Save or confirm when you are ready.</p> : null}
      {data.newer_ai_draft ? <p className="mt-2 text-sm">{readOnly ? "A newer AI draft is available. Survivor corrections are preserved." : "A newer AI assessment exists. Your saved corrections have been preserved."}</p> : null}
    </div>}
    {wizard && autosave.dirty ? <p role="status" className="text-sm text-muted-foreground">{autosave.saving ? "Saving your timeline…" : autosave.error || "Changes waiting to save."}</p> : null}
    {wizard && data.status === "private_draft" && !draft ? <p className="text-sm text-muted-foreground">Your private draft is saved.</p> : null}
    {wizard ? (events.length ? <CompactTimelineList events={events} disabled={saving || !editable} onChange={edit} /> : null) : draft ? <fieldset disabled={saving} className="space-y-5"><legend className="sr-only">Edit reported events</legend>{events.map((event, index) => <div key={event.id} className="space-y-3 border-b border-border pb-5">
      <p className="text-sm font-semibold">{index === 0 ? "What happened first?" : `What happened next? · Event ${index + 1}`}</p>
      <label className="block space-y-1 text-sm">When did it happen? (optional)<Input maxLength={200} value={event.reported_time ?? ""} placeholder="Exact date, early January, after the call, or leave blank" onChange={(e) => edit(events.map((item, i) => i === index ? { ...item, reported_time: e.target.value || null, date_start: null, date_end: null, time_precision: "unknown", source: "survivor" } : item))} /></label>
      <label className="block space-y-1 text-sm">What happened<Textarea maxLength={4000} value={event.text} onChange={(e) => edit(events.map((item, i) => i === index ? { ...item, text: e.target.value, source: "survivor" } : item))} /></label>
      {event.time_anchor && event.reported_time ? <p className="text-xs text-muted-foreground">Recorded {event.recorded_at ? new Date(event.recorded_at).toLocaleString("en-GB", { timeZone: event.time_zone || "UTC" }) : event.time_anchor} ({event.time_zone || "UTC"}). {event.time_precision === "month" || event.time_precision === "year" || event.time_precision === "range" ? "Approximate timing." : ""}</p> : null}
      {event.source_excerpt ? <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">From my story</summary><p className="mt-2 whitespace-pre-wrap leading-6">{event.source_excerpt}</p></details> : null}
      <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={event.order_uncertain ?? false} onChange={(e) => edit(events.map((item, i) => i === index ? { ...item, order_uncertain: e.target.checked } : item))} />I’m unsure where this event belongs</label>
      <div className="flex flex-wrap gap-2">{([-1, 1] as const).map((direction) => <Button key={direction} size="sm" variant="outline" disabled={index + direction < 0 || index + direction >= events.length} aria-label={`Move event ${index + 1} ${direction < 0 ? "earlier" : "later"}`} onClick={() => { const moved = [...events]; [moved[index], moved[index + direction]] = [moved[index + direction], moved[index]]; edit(moved); }}>{direction < 0 ? "Move earlier" : "Move later"}</Button>)}<Button size="sm" variant="ghost" onClick={() => edit(events.filter((_, i) => i !== index))} aria-label={`Remove event ${index + 1}`}>Remove</Button></div>
    </div>)}</fieldset> : events.length ? <DragDropProvider><ol aria-label="Reported events">{events.map((event, index) => <TimelineEventCard key={event.id} event={{ id: event.id, dateLabel: `${event.reported_time || "Date not specified"}${event.time_anchor && event.reported_time ? ` · Relative to ${event.time_anchor}${event.time_zone ? ` (${event.time_zone})` : ""}` : ""}${event.order_uncertain ? " · Order uncertain" : ""}`, title: event.title || `Event ${index + 1}`, description: event.text, time: event.time ?? undefined, location: event.location ?? undefined, linkedEvidenceCount: event.evidence_ids?.length, status: "current", source: data.status === "ai_draft" || (event.source === "ai_suggestion" && data.status !== "survivor_confirmed") ? "generated" : "survivor", attachments: [] }} index={index} total={events.length} isLast={index === events.length - 1} readOnly reviewerAction={allowClarification ? <TimelineEventClarification key={`${event.id}:${data.version}:${data.assessment_id}`} caseId={caseId} event={event} version={data.version} assessmentId={data.assessment_id} /> : undefined} audience={readOnly ? "reviewer" : "survivor"} onRespond={() => { if (editable) edit([...events]); }} onEdit={() => { if (editable) edit([...events]); }} onEditDate={() => {}} onMove={() => {}} />)}</ol></DragDropProvider> : readOnly ? null : <p className="text-sm text-muted-foreground">You can leave gaps or come back to this later.</p>}
    {editable ? <div className="flex flex-wrap gap-2">
      {!wizard && !draft && events.length > 0 ? <Button variant="outline" onClick={() => edit([...events])}>Correct timeline</Button> : null}
      {(!wizard || (data.ai_timeline_allowed && draft === null && events.length === 0)) && <TimelineAISuggestions automatic={wizard} caseId={caseId} disabled={saving || draft !== null} onUse={(suggested, version, storyVersion) => {
        if (version !== data.version || (storyVersion !== undefined && storyVersion !== data.story_version)) { setNotice("Your timeline changed. Refresh it before using these suggestions."); return; }
        const additions = suggested.filter(event => !events.some(existing => existing.text.trim() === event.text.trim()));
        if (events.length + additions.length > 100) { setNotice("Keep the timeline to 100 events or fewer."); return; }
        edit([...events, ...additions]);
        if (!wizard) setNotice("AI suggestions added as a draft. Check dates and order before confirming.");
      }} />}
      <Button variant="outline" disabled={saving || events.length >= 100} onClick={() => edit([...events, { id: crypto.randomUUID(), text: "", reported_time: null, order_uncertain: false }])}>{events.length ? "Add something else" : "Write a moment myself"}</Button>
      {draft ? <>{!wizard && <Button disabled={saving || events.some((item) => !item.text.trim())} onClick={() => void save(false, undefined, true)}>Save private draft</Button>}<Button variant="ghost" disabled={saving} onClick={() => { draftRef.current=null; versionRef.current=null; setDraft(null); setBase(null); setNotice(""); void query.refetch(); }}>Undo changes</Button></> : !wizard ? <Button variant="ghost" onClick={() => void query.refetch()}>Refresh</Button> : null}
      {!wizard && <Button disabled={saving || !events.length || events.some((item) => !item.text.trim()) || (!draft && data.status === "survivor_confirmed" && !data.needs_review)} onClick={() => void save(true)}>{saving ? "Saving…" : "Confirm timeline as remembered"}</Button>}
    </div> : <Button variant="outline" onClick={() => void query.refetch()}>Refresh timeline</Button>}
    {wizard ? <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
      <Button data-save-exit variant="outline" disabled={saving} onClick={() => { void continueAfterSave(false, onExit, true, true); }}>Save draft and exit</Button>
      <Button variant="ghost" disabled={saving} onClick={() => void continueAfterSave(false, onContinue, true, true)}>Do this later</Button>
      <Button disabled={saving} onClick={() => { if (draft || events.length) void continueAfterSave(true, onContinue); else void continueAfterSave(false, onContinue, true, true); }}>Continue to evidence</Button>
    </div> : null}
    {notice ? <p role="status" className="text-sm">{notice}</p> : null}
  </section>;
}
