import type { CaseSnapshot } from "@/features/cases/narrative";

export type CaseListStatus = "draft" | "submitted" | "lawyer_assigned" | "under_review" | "evidence_verified" | "court_ready" | "action_needed" | "closed";

export type CaseListItem = {
  id: string;
  caseNumber: string;
  status: CaseListStatus;
  submittedAt: string;
  savedAt?: string;
  updatedAt?: string;
  progressStatus?: CaseListStatus;
  dateLabel?: string;
  description: string;
};

export type CaseFilter = "all" | "active" | "attention" | "closed";

export type CaseDetail = CaseListItem & {
  snapshot?: CaseSnapshot;
  survivorAlias?: string;
  advisor: { name: string; initials: string; averageReplyMinutes?: number | null };
  latestUpdate: string;
  latestUpdateAt: string;
  nextSteps: string;
};
