"use client";

import { useEffect, useState } from "react";
import { LockSimpleIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { intakeReceiptSchema, type SurvivorIntake } from "@/features/intake/schema";
import { useCaseIntake } from "@/features/intake/queries";
import { SurvivorIntakeFields } from "./survivor-intake-fields";

const answerLabels = { not_asked: "Not answered", yes: "Yes", no: "No", unsure: "Not sure", declined: "Prefers not to say" };
export function StaffUrgentSafetyAlert() {
  return <p role="status" className="rounded-lg bg-brand-warm-surface p-3 text-sm leading-5 text-brand-primary-dark">
    <strong>Urgent safety concern reported.</strong> Check safe-contact instructions before responding. This does not contact emergency services.
  </p>;
}

export function SurvivorIntakePanel({ caseId, owner = false, showUrgentAlert = true, onDirtyChange }: { caseId: string; owner?: boolean; showUrgentAlert?: boolean; onDirtyChange?: (dirty: boolean) => void }) {
  const client = useQueryClient();
  const { url, queryKey, query } = useCaseIntake(caseId, owner);
  const [draft, setDraft] = useState<{ intake: SurvivorIntake; version: number } | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const data = query.data, intake = data?.intake;
  useEffect(() => { onDirtyChange?.(draft !== null); return () => onDirtyChange?.(false); }, [draft, onDirtyChange]);
  async function save() {
    if (!draft || busy) return;
    setBusy(true); setError("");
    try {
      const saved = intakeReceiptSchema.parse(await browserApiRequest(url, { method: "PUT", body: JSON.stringify({ expected_version: draft.version, intake: draft.intake }) }));
      client.setQueryData(queryKey, saved); setDraft(null); setNotice("Your preferences are saved.");
      void client.invalidateQueries({ queryKey: ["framework-assessment", caseId] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your preferences could not be saved. Your changes are still here."); }
    finally { setBusy(false); }
  }
  const supplied = intake ? [
    ["Name or initials", intake.preferred_name], ["Safety details", intake.safety_details], ["Contact time / restrictions", intake.contact_window],
    ["Confidentiality instructions", intake.confidentiality], ["Reported location", intake.harm_location], ["Reported impact", intake.impact],
    ["Desired outcome", intake.desired_outcome], ["Support details", intake.support_details],
  ].filter(([, value]) => value) : [];
  const contactInstructions = new Set(["Safety details", "Contact time / restrictions", "Confidentiality instructions"]);
  const heading = owner ? "Your preferences" : "Safety and contact";
  const urgentStaffReview = !owner && data?.safety_review_requested;
  return <section aria-label={heading} className="@container space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-heading text-lg font-bold text-brand-primary-dark">{heading}</h2>
      {owner && !draft && intake && data?.can_edit ? <Button variant="outline" onClick={() => { setDraft({ intake, version: data.version }); setError(""); setNotice(""); }}>Edit preferences</Button> : null}
    </div>
    {query.isPending ? <p role="status" className="text-sm">Loading preferences…</p> : !intake || !data ? <div role="alert"><p className="text-sm">Preferences could not be loaded.</p><Button className="mt-3" variant="outline" onClick={() => void query.refetch()}>Retry</Button></div> : <>
      {data.safety_review_requested && showUrgentAlert ? (owner ? <p role="status" className="rounded-lg bg-brand-warm-surface p-3 text-sm leading-5 text-brand-primary-dark">You reported an urgent safety concern. Submitted reports are flagged for the organization review. This does not contact emergency services.</p> : <StaffUrgentSafetyAlert />) : null}
      {draft ? <form className="space-y-5" onSubmit={event => { event.preventDefault(); void save(); }}><fieldset disabled={busy} className="min-w-0 space-y-5"><legend className="sr-only">Edit safety and contact preferences</legend><SurvivorIntakeFields value={draft.intake} onChange={value => setDraft({ ...draft, intake: value })} /><div className="flex flex-wrap gap-3"><Button type="submit" loading={busy}>Save preferences</Button><Button type="button" variant="outline" onClick={() => { setDraft(null); setError(""); }}>Cancel</Button></div></fieldset></form> : <>
        <dl className={`grid gap-x-5 gap-y-3 rounded-lg bg-brand-blue-surface p-4 text-sm ${urgentStaffReview ? "" : "@xs:grid-cols-2"}`}>
          {!urgentStaffReview ? <div><dt className="text-brand-primary">Urgent safety concern</dt><dd className="mt-1 font-semibold">{answerLabels[intake.immediate_concern]}</dd></div> : null}
          <div><dt className="text-brand-primary">Contact outside the app</dt><dd className="mt-1 font-semibold">{intake.safe_to_contact === "yes" ? intake.contact_channel === "email" ? (intake.contact_window || intake.confidentiality) ? "Email by staff arrangement; automatic emails paused" : "Neutral email updates to account email permitted" : "In-app messages only" : intake.safe_to_contact === "no" ? "Do not contact outside the app" : answerLabels[intake.safe_to_contact]}
            {intake.safe_to_contact !== "yes" && intake.safe_to_contact !== "no" ? <span className="mt-1 block font-normal leading-5">Use in-app messages only.</span> : null}
          </dd></div>
          {supplied.filter(([label]) => contactInstructions.has(label)).map(([label, value]) => <div key={label} className="col-span-full border-t border-brand-primary/15 pt-3"><dt className="font-medium text-brand-primary">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-6">{value}</dd></div>)}
        </dl>
        <details className="space-y-3">
          <summary className="cursor-pointer rounded-md py-2 text-sm font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-ring">More case details</summary>
          <dl className="space-y-3 text-sm">{supplied.filter(([label]) => !contactInstructions.has(label)).map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-6">{value}</dd></div>)}<div><dt className="text-muted-foreground">Additional support requested</dt><dd className="mt-1">{answerLabels[intake.support_requested]}</dd></div></dl>
          {!owner ? <p className="text-xs leading-5 text-muted-foreground">The survivor provided these answers. Ask about missing details. AI requests and generated documents exclude these preferences.</p> : null}
        </details>
        {owner ? <p className="flex items-start gap-2 border-t border-border pt-4 text-sm leading-5 text-muted-foreground">
          <LockSimpleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-primary" />
          <span>Adaba keeps your answers out of AI requests and generated documents. The team may ask you about details you leave blank.</span>
        </p> : null}
      </>}
    </>}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}{notice ? <p role="status" className="text-sm text-success">{notice}</p> : null}
  </section>;
}
