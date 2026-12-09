import { TestPhaseBanner } from "@/components/ui/test-phase-banner";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Check, ShieldCheck } from "@phosphor-icons/react/dist/ssr";


import { WizardSaveExit } from "./wizard-save-exit";

type ReportWizardShellProps = {
  activeStep: 1 | 2 | 3 | 4;
  children: ReactNode;
};

const WIZARD_STEPS = [
  { number: 1, label: "Consent" },
  { number: 2, label: "Testimony" },
  { number: 3, label: "Timeline" },
  { number: 4, label: "Evidence" },
] as const;

export function ReportWizardShell({
  activeStep,
  children,
}: ReportWizardShellProps) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <TestPhaseBanner />
      <Image
        src="/community/landscape.svg"
        alt=""
        fill
        preload
        sizes="100vw"
        className="pointer-events-none -z-10 object-cover object-bottom"
      />

      <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between px-5 pb-8 pt-7 sm:px-8 sm:pb-10 lg:px-12 lg:pt-9">
        <Link
          href="/survivor/dashboard"
          aria-label="Justice Intake dashboard"
          className="inline-flex min-h-10 items-center rounded-sm"
        >
          <Image
            src="/community/wordmark-dark.svg"
            alt="Justice Intake"
            width={2026}
            height={383}
            loading="eager"
            unoptimized
            className="h-auto w-[128px] sm:w-[146px]"
          />
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 items-center gap-2 rounded-[10px] bg-brand-blue-surface px-3 text-xs font-medium text-foreground sm:px-4 sm:text-sm">
            <ShieldCheck aria-hidden="true" className="size-4 text-success" />
            <span className="hidden sm:inline">Private &amp; Encrypted</span>
            <span className="sm:hidden">Encrypted</span>
          </div>
          <span aria-hidden="true" className="h-10 w-px bg-border" />
          <WizardSaveExit />
        </div>
      </header>

      <nav
        aria-label="Report progress"
        className="border-b border-border/80 px-5 sm:px-8 lg:px-12"
      >
        <ol className="mx-auto flex w-full max-w-[1260px] items-start pb-4">
          {WIZARD_STEPS.map((step, index) => {
            const isActive = step.number === activeStep;
            const isComplete = step.number < activeStep;

            return (
              <li
                key={step.number}
                className="flex min-w-0 flex-1 items-start last:flex-none"
                aria-current={isActive ? "step" : undefined}
              >
                <div className="flex w-16 shrink-0 flex-col items-center gap-2 sm:w-24">
                  <span
                    className={
                      isActive
                        ? "flex size-11 items-center justify-center rounded-full bg-brand-primary font-heading text-lg font-medium text-white shadow-sm"
                        : isComplete
                          ? "flex size-11 items-center justify-center rounded-full bg-success font-heading text-lg font-medium text-white shadow-sm"
                          : "flex size-11 items-center justify-center rounded-full border-2 border-border bg-card/80 font-heading text-lg font-medium text-muted-foreground"
                    }
                  >
                    {isComplete ? (
                      <Check aria-hidden="true" weight="bold" className="size-5" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span
                    className={
                      isActive || isComplete
                        ? "font-heading text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-brand-primary sm:text-xs"
                        : "font-heading text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground sm:text-xs"
                    }
                  >
                    {step.label}
                  </span>
                </div>

                {index < WIZARD_STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={
                      isComplete
                        ? "mt-[21px] h-0.5 flex-1 bg-success"
                        : "mt-[21px] h-0.5 flex-1 bg-border"
                    }
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex flex-1 flex-col px-5 pb-6 pt-7 sm:px-8 sm:pt-9 lg:px-12">
        {children}
      </div>

      <footer className="px-5 pb-5 pt-2 text-center text-xs font-medium text-brand-primary sm:text-sm">
        © 2026 the deployment operator. All rights reserved.
      </footer>
    </main>
  );
}
