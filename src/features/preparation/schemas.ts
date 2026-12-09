import { z } from "zod";
import { uuidSchema } from "@/lib/api/schemas";
import { reportedConductSchema } from "./reported-conduct";

export const reviewedViolationSchema = z.object({ category: z.string().trim().min(1).max(150), reasoning: z.string().trim().min(1).max(4000), uncertainties: z.array(z.string().trim().min(1).max(1000)).max(10), source_ids: z.array(z.string().min(1).max(1000)).max(20) }).strict();
export const documentTypeSchema = z.enum(["affidavit", "evidence_inventory", "clarifications", "case_summary"]);
export const reviewSchema = z.object({
  id: uuidSchema, document_type: documentTypeSchema, decision: z.enum(["reviewed", "changes_requested"]),
  reviewed_violations: z.array(reviewedViolationSchema).nullable().optional(), notes: z.string(), document_text: z.string(), reviewer: z.string(), reviewed_at: z.string(),
});
export const workspaceSchema = z.object({
  status: z.enum(["not_requested", "queued", "processing", "failed", "complete"]),
  error_code: z.string().nullable().optional(),
  assessment: z.object({ id: uuidSchema, model_id: z.string(), prompt_version: z.string(),
    context: z.record(z.string(), z.unknown()), result: z.object({
      reported_conduct: reportedConductSchema.optional(),
      case_preparation: z.object({
        affidavit: z.object({ drafting_mode: z.string().optional(), notice: z.string(),
          missing_fields: z.array(z.object({ field: z.string(), value: z.unknown() })),
          review_requirements: z.array(z.string()).optional(), blockers: z.array(z.string()) }),
        review_checklist: z.array(z.string()),
      }).optional(),
    }).passthrough() }).nullable(),
  documents: z.array(z.object({ type: documentTypeSchema, title: z.string(), text: z.string().nullable(),
    unavailable_reason: z.string().nullable(), review: reviewSchema.nullable() })),
});
export const reviewInputSchema = z.object({ assessment_id: uuidSchema, document_type: documentTypeSchema,
  expected_review_id: uuidSchema.nullable(), decision: z.enum(["reviewed", "changes_requested"]),
  reviewed_violations: z.array(reviewedViolationSchema).max(20).optional(), notes: z.string().max(4000), edited_text: z.string().trim().min(1).max(60000).optional(),
}).strict().refine(data => data.reviewed_violations === undefined || (data.document_type === "case_summary" && data.decision === "reviewed" && Boolean(data.notes.trim())), { message: "Classification corrections need a reviewed case assessment and a reason.", path: ["notes"] }).refine((data) => data.decision !== "changes_requested" || Boolean(data.notes.trim()),
  { message: "Explain the changes that are needed.", path: ["notes"] });
export const reviewCaseListSchema = z.array(z.object({ id: uuidSchema, case_no: z.string(), status: z.string(), assigned_lawyer_id: uuidSchema.nullable() }));
export type Workspace = z.infer<typeof workspaceSchema>;
export type ReviewCase = z.infer<typeof reviewCaseListSchema>[number];
export type PreparationDocument = Workspace["documents"][number];
