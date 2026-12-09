import { CheckIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";

import type { CaseListStatus } from "@/components/survivor/cases/types";
import { cn } from "@/lib/utils";

const steps = ["Submitted", "Under Review", "Lawyer Assigned", "Evidence Verified", "Court Ready", "Closed"];

function currentStep(status: CaseListStatus) {
  if (status === "draft") return -1;
  if (status === "submitted") return 0;
  if (status === "lawyer_assigned") return 2;
  if (status === "under_review") return 1;
  if (status === "evidence_verified" || status === "action_needed") return 3;
  if (status === "court_ready") return 4;
  return 5;
}

export function CaseProgress({
  status,
  completedTone = "primary",
}: {
  status: CaseListStatus;
  completedTone?: "primary" | "success";
}) {
  const current = currentStep(status);
  const closed = status === "closed";
  const usesSuccess = completedTone === "success" || closed;
  return <div className="relative min-w-0 sm:min-w-[650px]" aria-label={`Case progress: ${status === "draft" ? "Draft — not submitted" : steps[current]}`}>
    <div className="absolute left-[8.333%] right-[8.333%] top-[11px] h-0.5 bg-border" />
    <div className={cn("absolute left-[8.333%] top-[11px] h-0.5", usesSuccess ? "bg-success" : "bg-brand-primary")} style={{ width: closed ? "0%" : `${(Math.max(0, current) / (steps.length - 1)) * 83.334}%` }} />
    <div className="relative grid grid-cols-6">{steps.map((label, index) => { const complete = closed ? index === 0 || index === 5 : index < current; const active = index === current; const attention = status === "action_needed" && active; return <div key={label} className="flex flex-col items-center text-center"><span className={cn("flex size-6 items-center justify-center rounded-full border bg-card text-white", complete && (usesSuccess ? "border-success bg-success" : "border-brand-primary bg-brand-primary"), attention ? "border-brand-gold-soft text-brand-gold-ink" : active ? "border-[3px] border-brand-primary" : !complete && "border-border")}>{complete ? <CheckIcon aria-hidden="true" className="size-3.5" weight="bold" /> : attention ? <WarningIcon aria-hidden="true" className="size-3.5" /> : active ? <span className="size-2 rounded-full bg-brand-primary" /> : null}</span><span className={cn("mt-2 max-w-20 text-[10px] leading-3 sm:text-xs sm:leading-4 text-muted-foreground", complete && (usesSuccess ? "text-success" : "text-brand-primary"), active && "text-brand-primary", attention && "text-brand-gold-ink")}>{label}</span></div>; })}</div>
  </div>;
}
