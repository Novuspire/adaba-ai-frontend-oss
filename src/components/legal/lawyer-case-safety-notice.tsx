"use client";

import { ArrowRight, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { useCaseIntake } from "@/features/intake/queries";

export function LawyerCaseSafetyNotice({ caseId, safetyHref }: { caseId: string; safetyHref: string }) {
  const { query } = useCaseIntake(caseId);
  if (query.isPending) return null;

  const intake = query.data?.intake;
  const urgent = query.data?.safety_review_requested;
  const contact = !intake || query.isError
    ? "Contact preferences unavailable. Use in-app messages only."
    : intake.safe_to_contact !== "yes" || intake.contact_channel !== "email"
      ? "Use in-app messages only."
      : intake.contact_window || intake.confidentiality
        ? "Email by staff arrangement only."
        : null;
  if (!urgent && !contact) return null;

  return (
    <section aria-label="Safety notice" className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-4 py-2.5 text-sm text-brand-primary-dark ${urgent ? "bg-brand-warm-surface" : "bg-brand-blue-surface"}`}>
      <p role="status" className="flex items-start gap-2 leading-6">
        <ShieldAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
        <span>{urgent ? <strong>Urgent safety concern reported.</strong> : null}{urgent && contact ? " " : null}{contact}</span>
      </p>
      <Link href={safetyHref} className="inline-flex min-h-8 items-center gap-1.5 rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
        Safety &amp; privacy <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
      </Link>
    </section>
  );
}
