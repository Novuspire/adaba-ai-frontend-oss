import { z } from "zod";

import type {
  caseSchema,
  caseStatusSchema,
  createCaseInputSchema,
  deleteCaseConfirmationSchema,
  deleteCaseInitiationSchema,
  deleteCaseInputSchema,
} from "@/features/cases/schemas";

export type Case = z.infer<typeof caseSchema>;
export type CaseStatus = z.infer<typeof caseStatusSchema>;
export type CreateCaseInput = z.infer<typeof createCaseInputSchema>;
export type DeleteCaseInput = z.infer<typeof deleteCaseInputSchema>;
export type DeleteCaseInitiation = z.infer<typeof deleteCaseInitiationSchema>;
export type DeleteCaseConfirmation = z.infer<typeof deleteCaseConfirmationSchema>;

export type CaseDashboardSummary = {
  total: number;
  actionNeeded: number;
  byStatus: Record<CaseStatus, number>;
};
