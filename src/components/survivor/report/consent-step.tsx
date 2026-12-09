"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
} from "@phosphor-icons/react";

import { postConsentAcceptance } from "@/features/consent/api";
import { CONSENT_VERSION, type SavedConsentChoices } from "@/features/consent/schemas";
import { Button, buttonVariants } from "@/components/ui/button";

type ConsentFormValues = {
  encryptedStorage: boolean;
  aiTimelineProcessing: boolean;
  aiCaseAssessment: boolean;
  editBeforeSubmission: boolean;
  legalSupportSharing: boolean;
};

const CONSENT_ITEMS: ReadonlyArray<{
  name: keyof ConsentFormValues;
  label: string;
  optional?: boolean;
}> = [
  {
    name: "encryptedStorage",
    label:
      "I understand my testimony and evidence will be encrypted and stored securely within the Justice Intake ecosystem.",
  },
  {
    name: "editBeforeSubmission",
    label:
      "I can pause, edit, or delete my testimony at any time before final submission.",
  },
  {
    name: "legalSupportSharing",
    label:
      "I understand that the organization staff can read my report after I submit it for human review.",
  },
  {
    name: "aiTimelineProcessing",
    label: "Use AI to suggest a timeline from a limited copy of my story. (Optional)",
    optional: true,
  },
];

const ENTRANCE_EASE = [0.23, 1, 0.32, 1] as const;

export function ConsentStep({ caseId, savedChoices }: { caseId?: string; savedChoices?: SavedConsentChoices }) {
  const router = useRouter();
  const [reportId, setReportId] = useState(caseId);
  const reduceMotion = useReducedMotion();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isNavigating, startNavigation] = useTransition();
  const {
    control,
    register,
    handleSubmit,
    setValue,
  } = useForm<ConsentFormValues>({
    mode: "onChange",
    defaultValues: {
      encryptedStorage: Boolean(savedChoices),
      editBeforeSubmission: Boolean(savedChoices),
      legalSupportSharing: Boolean(savedChoices),
      aiTimelineProcessing: savedChoices?.aiTimelineProcessing ?? false,
      aiCaseAssessment: savedChoices?.aiCaseAssessment ?? true,
    },
  });
  const consentValues = useWatch({ control });
  const assessmentOn = consentValues.aiCaseAssessment ?? true;
  const hasAllConsents = CONSENT_ITEMS.every(
    (item) => item.optional || consentValues[item.name],
  );

  function continueWith(aiCaseAssessment: boolean) {
    return handleSubmit((values) => {
      setValue("aiCaseAssessment", aiCaseAssessment);
      startNavigation(async () => {
        setSaveError(null);
        try {
          const id = reportId ?? crypto.randomUUID();
          setReportId(id);
          await postConsentAcceptance({ version: CONSENT_VERSION, ...values, aiCaseAssessment, caseId: id });
          router.push(`/survivor/reports/new/testimony?caseId=${id}`);
        } catch {
          setSaveError("We couldn’t save your consent. Please try again.");
        }
      });
    });
  }

  return (
    <motion.section
      aria-labelledby="consent-step-title"
      initial={
        reduceMotion
          ? { opacity: 0.9 }
          : { opacity: 0.86, transform: "translate3d(0, 10px, 0)" }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={{ duration: reduceMotion ? 0.15 : 0.42, ease: ENTRANCE_EASE }}
      className="mx-auto flex w-full max-w-[784px] flex-1 flex-col"
    >
      <div className="grid items-center gap-4 sm:grid-cols-[180px_1px_1fr] sm:gap-7">
        <h1
          id="consent-step-title"
          className="max-w-[8ch] text-balance font-heading text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] text-brand-primary sm:text-[2.25rem]"
        >
          Before you begin
        </h1>
        <span
          aria-hidden="true"
          className="hidden h-[68px] w-px bg-border sm:block"
        />
        <p className="max-w-[63ch] text-sm leading-6 text-muted-foreground sm:text-base">
          We’re here to support you. Please read and confirm the following. You
          can pause or exit at any time; nothing is shared with a lawyer until
          you choose to submit it.
        </p>
      </div>

      <details className="mt-6 rounded-xl border border-border bg-card px-5 py-4 text-sm leading-6">
        <summary className="cursor-pointer font-semibold text-brand-primary">How Adaba uses your story</summary>
        <p className="mt-3 text-muted-foreground">When you submit, the organization staff can read your report and assign a lawyer. You can choose whether to share with an assigned lawyer when you write your story.</p>
        <p className="mt-2 text-muted-foreground">You can submit for human review without AI. Timeline suggestions are optional. We’ll ask before sending a recording for AI processing.</p>
        <p className="mt-2 text-muted-foreground">You can correct your story and timeline. Your lawyer reviews the AI’s suggestions and drafts before using them.</p>
      </details>
      <form
        onSubmit={(event) => event.preventDefault()}
        className="mt-7 flex flex-1 flex-col sm:mt-8"
      >
        {saveError && (
          <p role="alert" className="mb-4 text-sm text-destructive">{saveError}</p>
        )}
        <label className="mb-4 cursor-pointer rounded-xl border border-brand-primary/20 bg-brand-blue-surface p-4 sm:p-5">
          <span className="flex min-h-8 items-center justify-between gap-4">
            <span id="assessment-label" className="font-heading font-bold text-brand-primary">AI case assessment</span>
            <span className="flex shrink-0 items-center gap-2.5">
              <span aria-hidden="true" className="text-sm font-semibold text-brand-primary">{assessmentOn ? "On" : "Off"}</span>
              <span className="relative inline-flex h-6 w-11">
                <input
                  type="checkbox"
                  role="switch"
                  aria-labelledby="assessment-label"
                  aria-describedby="assessment-description"
                  defaultChecked={savedChoices?.aiCaseAssessment ?? true}
                  disabled={isNavigating}
                  {...register("aiCaseAssessment")}
                  className="peer h-6 w-11 cursor-pointer appearance-none rounded-full bg-brand-interactive/55 transition-colors checked:bg-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/30 focus-visible:ring-offset-2 motion-reduce:transition-none"
                />
                <span className="pointer-events-none absolute left-1 top-1 size-4 rounded-full bg-card transition-transform peer-checked:translate-x-5 motion-reduce:transition-none" />
              </span>
            </span>
          </span>
          <span id="assessment-description" className="mt-2 block max-w-[66ch] text-sm leading-6 text-foreground">
            AI processing can help the organization review your report sooner by drafting a summary and case documents. It can use your story, timeline and evidence notes after you submit.
          </span>
        </label>
        <fieldset disabled={isNavigating} className="rounded-xl bg-card px-5 py-2 shadow-card sm:px-6 sm:py-3">
          <legend className="sr-only">Consent acknowledgements</legend>
          {CONSENT_ITEMS.map((item) => (
            <label
              key={item.name}
              className="group flex min-h-[72px] cursor-pointer items-start gap-4 py-5 text-sm leading-6 text-foreground sm:min-h-[76px] sm:px-1 sm:text-base"
            >
              <span className="relative mt-0.5 flex size-5 shrink-0">
                <input
                  type="checkbox"
                  {...register(item.name, { required: !item.optional })}
                  className="peer size-5 cursor-pointer appearance-none rounded-[5px] border border-brand-primary bg-card transition-colors checked:bg-brand-primary focus-visible:ring-3 focus-visible:ring-brand-interactive/30 focus-visible:ring-offset-2"
                />
                <Check
                  aria-hidden="true"
                  weight="bold"
                  className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 peer-checked:opacity-100"
                />
              </span>
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>

        <div className="mt-4 flex flex-col gap-3 pb-8 sm:flex-row sm:items-center">
          <Button
            type="button"
            onClick={continueWith(assessmentOn)}
            disabled={!hasAllConsents || isNavigating}
            loading={isNavigating}
            loadingText="Opening testimony…"
            className="min-h-11 whitespace-normal text-center"
          >
            {assessmentOn ? "Agree to AI assessment and continue" : "Continue without AI assessment"}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
          {assessmentOn && (
            <Button type="button" variant="outline" onClick={continueWith(false)} disabled={!hasAllConsents || isNavigating} className="min-h-11 whitespace-normal text-center">
              Continue without AI assessment
            </Button>
          )}
          <Link href="/survivor/dashboard" className={buttonVariants({ variant: "ghost", className: "min-h-11 sm:ml-auto" })}>Exit</Link>
        </div>
      </form>
    </motion.section>
  );
}
