import { Badge } from "@/components/ui/badge";
import { CaseProgress } from "@/components/survivor/cases/case-progress";
import type { CaseDetail } from "@/components/survivor/cases/types";

const stageByStatus = { draft: 0, submitted: 1, lawyer_assigned: 3, under_review: 2, evidence_verified: 4, court_ready: 5, action_needed: 4, closed: 6 } as const;
const labelByStatus = { draft: "Draft", submitted: "Submitted", lawyer_assigned: "Lawyer assigned", under_review: "Under review", evidence_verified: "Evidence verified", court_ready: "Court ready", action_needed: "Action needed", closed: "Closed" } as const;

export function CaseDetailHeader({ caseDetail }: { caseDetail: CaseDetail }) {
  const stage = stageByStatus[caseDetail.progressStatus ?? caseDetail.status];
  return <header><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground">Case #{caseDetail.caseNumber}</h1><Badge variant="secondary" className={caseDetail.status === "action_needed" ? "bg-brand-warm-surface text-brand-gold-ink" : "text-brand-primary"}>{labelByStatus[caseDetail.status]} · {stage}/6</Badge></div><div className="mt-8 overflow-x-auto pb-2"><CaseProgress status={caseDetail.progressStatus ?? caseDetail.status} completedTone="success" /></div></header>;
}
