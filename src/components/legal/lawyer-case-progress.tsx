"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { legalCaseHref, type LegalCasesInput } from "@/features/legal-workspace/navigation";
import type { LegalDetail } from "@/features/legal-workspace/schemas";

export function LawyerCaseProgress({ detail, completed, listInput }: {
  detail: LegalDetail;
  completed: boolean[];
  listInput: LegalCasesInput;
}) {
  const guideId = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const overview = legalCaseHref(detail.id, "overview", listInput);
  const evidence = legalCaseHref(detail.id, "evidence", listInput);
  const documents = legalCaseHref(detail.id, "documents", listInput);
  const progress = `${overview}#case-progress-actions`;
  const assessment = detail.assessment.assessment;
  const hasAffidavit = Boolean(assessment?.result.case_preparation?.affidavit.rendered_text);
  const steps = [
    {
      label: "Case reviewed",
      instruction: "Read the testimony, evidence and case context. Then select Mark case reviewed.",
      href: `${overview}#case-assignment-review`, link: "Open assignment review",
      ready: true,
    },
    {
      label: "Confirm triage",
      instruction: assessment
        ? "Select Review AI draft to check its findings and sources, then record your review."
        : "No AI draft is available. You can continue with human review.",
      href: `${overview}#case-analysis`, link: "Open case assessment",
      ready: Boolean(assessment),
    },
    {
      label: "Evidence review",
      instruction: detail.case.evidence_count
        ? "Accept each item and resolve any context requests. Then select Mark evidence verified."
        : "No evidence yet. When it arrives, accept each item, then select Mark evidence verified.",
      href: evidence, link: "Open Evidence",
      ready: detail.case.evidence_count > 0,
    },
    {
      label: "Affidavit review",
      instruction: hasAffidavit
        ? "Review the draft in Documents and select Save review. Signing and filing are separate."
        : "When a draft is available, review it in Documents and select Save review.",
      href: documents, link: "Open Documents",
      ready: hasAffidavit,
    },
    {
      label: "Court ready",
      instruction: "Verify the evidence and review required documents. Then select Mark court ready in Case progress.",
      href: progress, link: "Open case progress",
      ready: detail.case.status === "evidence_verified" && completed[0],
    },
    {
      label: "Closed",
      instruction: detail.closed
        ? "This case is closed. You can still read its records."
        : "When work on the case is complete, select Close case and add a note for the survivor.",
      href: progress, link: "Open case progress",
      ready: false,
    },
  ];
  const next = detail.closed ? -1 : steps.findIndex((step, index) => step.ready && !completed[index]);
  const active = selected ?? (detail.closed ? steps.length - 1 : next);
  const guide = steps[active];
  const count = completed.filter(Boolean).length;

  return (
    <div role="group" aria-label={`Case progress: ${count} of ${steps.length} steps complete`} className="space-y-3">
      <div className="relative">
        <span aria-hidden="true" className="absolute left-[8.3%] right-[8.3%] top-5 hidden h-px bg-border sm:block" />
        <ol className="relative grid grid-cols-3 gap-1 sm:grid-cols-6">
          {steps.map(({ label }, index) => (
            <li key={label} className="min-w-0">
              <button
                type="button"
                aria-controls={guideId}
                aria-current={next === index ? "step" : undefined}
                aria-label={completed[index] ? `${label}, complete` : undefined}
                aria-pressed={active === index}
                onClick={() => setSelected(index === next ? null : index)}
                className={`flex min-h-14 w-full flex-col items-center gap-1.5 rounded-md px-1 py-1.5 text-center transition-colors hover:bg-brand-blue-surface/70 focus-visible:outline-2 focus-visible:outline-ring ${active === index ? "bg-brand-blue-surface font-semibold text-brand-primary-dark" : "text-muted-foreground"}`}
              >
                <span aria-hidden="true" className={`flex size-7 items-center justify-center rounded-full border-2 ${completed[index] ? "border-success bg-success text-white" : active === index || next === index ? "border-brand-primary bg-card" : "border-border bg-card"}`}>
                  {completed[index] ? <Check className="size-3.5" strokeWidth={2.8} /> : next === index ? <span className="size-2.5 rounded-full bg-brand-primary" /> : null}
                </span>
                <span className="dashboard-type-meta leading-tight">{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div id={guideId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-muted/60 px-3 py-2.5 sm:px-4">
        <p aria-live="polite" className="dashboard-type-data max-w-[68ch] leading-6 text-foreground">
          {guide ? <><strong>{active === next ? "Next step" : guide.label}.</strong> {guide.instruction}</> : "Use Messages to follow up on anything the case still needs."}
        </p>
        <Link href={guide?.href ?? legalCaseHref(detail.id, "messages", listInput)} className="dashboard-type-label inline-flex min-h-8 items-center gap-1.5 rounded-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          {guide?.link ?? "Open Messages"} <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
