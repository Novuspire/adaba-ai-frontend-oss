import { z } from "zod";
import { uuidSchema } from "@/lib/api/schemas";
import { caseSnapshotSchema } from "@/features/cases/narrative";
const count = z.number().int().nonnegative();
export const overviewSchema = z.object({
  generated_at: z.string().datetime({ offset: true }),
  counts: z.object({
    new_submissions: count, awaiting_assignment: count, active: count, closed: count,
    survivor_accounts: count.optional(),
    accounts_without_reports: count.optional(),
    draft_reports: count.optional(),
  }),
  awaiting_cases: z.array(caseSnapshotSchema.extend({
    id: uuidSchema, case_no: z.string(), alias: z.string(), issue_type: z.string().nullable(),
    suggested_issue: z.string().nullable(), submitted_at: z.string().nullable(),
    priority: z.enum(["High", "Medium", "Low"]).nullable(), consent_recorded: z.boolean(), lawyer_sharing_allowed: z.boolean(),
  })).max(5),
  lawyer_workload: z.array(z.object({ id: uuidSchema, name: z.string(), active_cases: count, verified: z.boolean() })).max(5),
  attention: z.array(z.object({ case_id: uuidSchema, case_no: z.string(), updated_at: z.string(),
    reason: z.enum(["assessment_failed", "sharing_required", "high_priority_unassigned"]),
  })).max(5),
});
export type OrganisationOverview = z.infer<typeof overviewSchema>;
