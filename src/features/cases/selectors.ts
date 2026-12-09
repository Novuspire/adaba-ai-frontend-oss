import type { Case, CaseDashboardSummary, CaseStatus } from "@/features/cases/types";

const CASE_STATUSES: CaseStatus[] = [
  "draft",
  "submitted",
  "under_review",
  "lawyer_assigned",
  "evidence_verified",
  "court_ready",
  "closed",
];

export function selectCaseDashboardSummary(cases: Case[]): CaseDashboardSummary {
  const byStatus = Object.fromEntries(
    CASE_STATUSES.map((status) => [status, 0]),
  ) as Record<CaseStatus, number>;

  for (const currentCase of cases) byStatus[currentCase.status] += 1;

  return {
    total: cases.length,
    actionNeeded: cases.filter((currentCase) => currentCase.action_needed).length,
    byStatus,
  };
}
