"use client";
import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { LawyerCaseRecord } from "./lawyer-cases-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { browserApiRequest } from "@/lib/api/browser";
import { reviewInputSchema } from "@/features/preparation/schemas";

type Entry = { category: string; reasoning: string; uncertainties: string[]; source_ids: string[] };
export function ClassificationEditor({ caseItem, onSaved }: { caseItem: LawyerCaseRecord; onSaved: () => void }) {
  const assessment = caseItem.detail?.assessment.assessment;
  const previous = caseItem.detail?.reviews.case_summary;
  const initial = previous?.reviewed_violations ?? assessment?.result.possible_violations.map(item => ({ category: item.category, reasoning: item.reasoning, uncertainties: item.uncertainties, source_ids: item.legal_references?.map(source => source.source_id) ?? [] })) ?? [];
  const [open, setOpen] = useState(false), [rows, setRows] = useState<Entry[]>(initial), [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false), [error, setError] = useState("");
  function change(index: number, fields: Partial<Entry>) { setRows(current => current.map((row, position) => position === index ? { ...row, ...fields } : row)); }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!assessment || saving) return;
    setSaving(true); setError("");
    try {
      const checked = reviewInputSchema.safeParse({ assessment_id: assessment.id, document_type: "case_summary", expected_review_id: previous?.id ?? null, decision: "reviewed", notes, reviewed_violations: rows.map(row => ({ ...row, uncertainties: row.uncertainties.map(value => value.trim()).filter(Boolean) })) });
      if (!checked.success) throw new Error(checked.error.issues[0]?.message ?? "Please check the classification fields.");
      const payload = checked.data;
      await browserApiRequest(`/api/review/cases/${caseItem.id}/document-reviews`, { method: "POST", body: JSON.stringify(payload) });
      setOpen(false); onSaved();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Classifications could not be saved. Please retry."); }
    finally { setSaving(false); }
  }
  return <>
    <Button type="button" size="sm" variant="soft-outline" disabled={!assessment || caseItem.detail?.closed || !caseItem.detail?.assignment_reviewed || saving} aria-expanded={open} onClick={() => setOpen(value => !value)} className="bg-card"><Pencil aria-hidden="true" className="size-3" />{initial.length ? "Edit classifications" : "Add classifications"}</Button>
    {open ? <form onSubmit={save} className="mt-3 w-full min-w-0 space-y-5 border-t border-border pt-5">
      <h3 className="font-heading font-semibold">Review classifications</h3>
      <p className="text-sm text-muted-foreground">Your saved review replaces the suggestions in the case assessment and its downloads.</p>
      {assessment?.result.possible_violations.length ? <details className="text-sm"><summary className="cursor-pointer font-medium">Original AI suggestions</summary><ul className="mt-3 space-y-3">{assessment.result.possible_violations.map((item, index) => <li key={index}><p className="font-medium">{item.category}</p><p className="mt-1 whitespace-pre-wrap break-words">{item.reasoning}</p></li>)}</ul></details> : null}
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        {rows.map((row, index) => <section key={index} aria-label={`Classification ${index + 1}`} className="min-w-0 space-y-3 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">Classification {index + 1}</h4><Button type="button" variant="ghost" size="sm" aria-label={`Remove classification ${index + 1}`} onClick={() => setRows(current => current.filter((_, position) => position !== index))}><Trash2 aria-hidden="true" />Remove</Button></div>
          <label className="block space-y-2 text-sm font-medium"><span>Violation or right affected</span><Input value={row.category} maxLength={150} required onChange={event => change(index, { category: event.target.value })} /></label>
          <label className="block space-y-2 text-sm font-medium"><span>Reasoning</span><Textarea value={row.reasoning} maxLength={4000} required onChange={event => change(index, { reasoning: event.target.value })} /></label>
          <label className="block space-y-2 text-sm font-medium"><span>Uncertainties (one per line)</span><Textarea value={row.uncertainties.join("\n")} maxLength={10000} onChange={event => change(index, { uncertainties: event.target.value.split("\n") })} /></label>
          {assessment?.result.retrieved_sources.length ? <fieldset className="min-w-0 space-y-2"><legend className="mb-2 text-sm font-medium">Supporting sources</legend>{assessment.result.retrieved_sources.map(source => <label key={source.source_id} className="flex min-w-0 items-start gap-2 text-sm"><input type="checkbox" checked={row.source_ids.includes(source.source_id)} onChange={event => change(index, { source_ids: event.target.checked ? [...row.source_ids, source.source_id] : row.source_ids.filter(id => id !== source.source_id) })} className="mt-1 shrink-0"/><span className="min-w-0 break-all">{source.source_id}</span></label>)}</fieldset> : null}
        </section>)}
        {!rows.length ? <p className="text-sm text-muted-foreground">Add a classification supported by your review, or explain why you are recording an empty list.</p> : null}
        <Button type="button" variant="soft-outline" disabled={rows.length >= 20} onClick={() => setRows(current => [...current, { category: "", reasoning: "", uncertainties: [], source_ids: [] }])}><Plus aria-hidden="true" />Add classification</Button>
        <label className="block space-y-2 text-sm font-medium"><span>Reason for this review</span><Textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={4000} required /></label>
      </fieldset>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={saving || !notes.trim()}>{saving ? "Saving…" : "Save classifications"}</Button><Button type="button" variant="soft-outline" disabled={saving} onClick={() => { setOpen(false); setRows(initial); setNotes(""); setError(""); }}>Cancel</Button></div>
    </form> : null}
  </>;
}
