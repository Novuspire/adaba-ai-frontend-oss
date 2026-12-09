"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import type { CaseRecord, CaseOptions } from "@/features/organisation-cases/schemas";
const field = "h-10 w-full rounded-md border border-organisation-line bg-organisation-surface px-3 text-sm text-organisation-ink focus-visible:outline-2 focus-visible:outline-ring";
export function CaseWorkflowControls({ record, options, onSaved }: { record: CaseRecord; options: CaseOptions; onSaved: () => void }) {
  const [issue, setIssue] = useState(record.issue_type ?? ""), [priority, setPriority] = useState(record.priority ?? "");
  const [jurisdiction, setJurisdiction] = useState(record.assessment_context.jurisdictions?.[0] ?? "");
  const [language, setLanguage] = useState(record.assessment_context.output_language ?? "en");
  const [busy, setBusy] = useState<string | null>(null), [message, setMessage] = useState<string | null>(null);
  const readOnly = record.status === "closed";
  async function saveReview(event: React.FormEvent) {
    event.preventDefault(); setBusy("review"); setMessage(null);
    try {
      await browserApiRequest(`/api/organisation/cases/${record.id}/intake`, { method: "PATCH", body: JSON.stringify({
        expected_updated_at: record.updated_at, issue_type: issue || null, priority: priority || null,
      }) }); onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Case details could not be saved."); }
    finally { setBusy(null); }
  }
  async function generate(event: React.FormEvent) {
    event.preventDefault(); setBusy("generate"); setMessage(null);
    let contextSaved = false;
    try {
      await browserApiRequest(`/api/organisation/cases/${record.id}/context`, { method: "PUT", body: JSON.stringify({ jurisdiction: jurisdiction || null,
        output_language: language, report_language: record.assessment_context.report_language ?? "und" }) }); contextSaved = true;
      await browserApiRequest(`/api/review/cases/${record.id}/triage`, { method: "POST" }); onSaved();
      setMessage("Generation requested. Open case documents to follow progress.");
    } catch (error) { setMessage(`${contextSaved ? "Jurisdiction saved. " : ""}${error instanceof Error ? error.message : "Generation could not be requested."}`); }
    finally { setBusy(null); }
  }
  return <section className="space-y-4 rounded-[10px] border border-organisation-line bg-organisation-surface p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="dashboard-type-section-title font-heading font-bold text-organisation-ink">Case preparation</h3>
      <Link className="text-sm font-semibold text-brand-interactive underline underline-offset-4" href={`/organisation/documents?case=${record.id}`}>View documents</Link></div>
    {message ? <p role="status" className="text-sm text-organisation-muted">{message}</p> : null}
    <form onSubmit={generate} className="space-y-3">
      <div><label htmlFor="case-jurisdiction" className="mb-1 block text-sm font-medium">Jurisdiction</label><select id="case-jurisdiction" className={field} disabled={readOnly || Boolean(busy)} value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)}>
        <option value="">Needs clarification</option>{options.jurisdictions.map((value) => <option key={value} value={value}>{value}</option>)}
      </select></div>
      <div><label htmlFor="case-output-language" className="mb-1 block text-sm font-medium">Document language code</label><input id="case-output-language" className={field} value={language} maxLength={35} required pattern="[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*" disabled={readOnly || Boolean(busy)} onChange={(event) => setLanguage(event.target.value)} /></div>
      <Button type="submit" loading={busy === "generate"} disabled={readOnly || Boolean(busy)}>Save jurisdiction and generate</Button>
      <p className="text-sm text-organisation-muted">{options.fictional_pilot ? "Fictional developer pilot. TEST rules are invented, not law." : "Only configured legal-library jurisdictions are available."} New documents require a fresh human review.</p>
    </form>
    <details className="border-t border-organisation-line pt-3"><summary className="cursor-pointer text-sm font-semibold text-organisation-ink">Review case details</summary>
      <form onSubmit={saveReview} className="mt-3 space-y-3">
        <div><label htmlFor="case-alias" className="mb-1 block text-sm font-medium">Survivor alias</label><input id="case-alias" className={field} readOnly value={record.alias} aria-describedby="case-alias-hint" /><p id="case-alias-hint" className="mt-1 text-sm text-organisation-muted">Managed by the survivor in their profile.</p></div>
        <div><label htmlFor="case-issue" className="mb-1 block text-sm font-medium">Reviewed issue type</label><input id="case-issue" className={field} maxLength={150} disabled={readOnly || Boolean(busy)} value={issue} onChange={(event) => setIssue(event.target.value)} /></div>
        <div><label htmlFor="case-priority" className="mb-1 block text-sm font-medium">Priority</label><select id="case-priority" className={field} disabled={readOnly || Boolean(busy)} value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option value="">Not reviewed</option>{["High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
        </select></div>
        <Button type="submit" loading={busy === "review"} disabled={readOnly || Boolean(busy)}>Save case details</Button>
      </form>
    </details>
  </section>;
}
