import { z } from "zod";
import { caseSchema } from "@/features/cases/schemas";
import { reportDraftSchema, type ReportDraftInput } from "@/features/reports/schemas";
import { uuidSchema } from "@/lib/api/schemas";
import { browserApiRequest } from "@/lib/api/browser";
export async function saveReportDraft(caseId: string, input: ReportDraftInput) {
  const id = uuidSchema.parse(caseId);
  const payload = reportDraftSchema.parse(input);
  return caseSchema.extend({story_version:z.number().int().optional(),intake_version:z.number().int().optional()}).parse(await browserApiRequest(`/api/case-reports/${id}`, {
    method: "PUT", body: JSON.stringify(payload),
  }));
}
