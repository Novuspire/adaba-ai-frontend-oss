import { reviewedViolationSchema } from "@/features/preparation/schemas";
import { caseThread } from "@/features/case-messaging/schemas";
import { z } from "zod";
import { organisationCase } from "@/features/organisation-cases/schemas";
import { uuidSchema } from "@/lib/api/schemas";
import { reportedConductSchema } from "@/features/preparation/reported-conduct";
export const legalFilter = z.enum(["all", "high-priority", "needs-review", "awaiting-response", "draft-ready"]);
export const legalSummary = organisationCase.extend({ reviewed_issue: z.string().nullable().optional(), assignment_reviewed: z.boolean(), triage_reviewed: z.boolean(), has_unread: z.boolean(), draft_ready: z.boolean() });
export const legalPageSchema = z.object({ items: z.array(legalSummary), counts: z.record(z.string(), z.number()), total: z.number(), active_count: z.number(), limit: z.number(), offset: z.number() });
const reference = z.object({ item_id: z.string(), quote: z.string() });
export const legalDetailSchema = z.object({ communication: caseThread.optional(), viewer_id: uuidSchema, case: legalSummary, id: uuidSchema, case_hash_key: z.string(), assignment_revision: z.string().nullable(), assignment_reviewed: z.boolean(),
  assessment: z.object({ status: z.string(), assessment: z.object({ id: uuidSchema, result: z.object({
    summary: z.array(z.object({ text: z.string() })).optional(),
    reported_conduct: reportedConductSchema.optional(),
    timeline: z.array(z.object({ text: z.string(), reported_time: z.string().nullable(), references: z.array(reference) })),
    possible_violations: z.array(z.object({ category: z.string(), reasoning: z.string(), legal_references: z.array(z.object({
      source_id: z.string(), source_version: z.string().optional(), passage: z.string().optional(),
    })).optional(), uncertainties: z.array(z.string()) })),
    retrieved_sources: z.array(z.object({ source_id: z.string(), source_version: z.string(), text: z.string() })),
    case_preparation: z.object({ affidavit: z.object({ rendered_text: z.string().nullable().optional() }) }).optional(),
  }).passthrough() }).passthrough().nullable() }).passthrough(),
  reviews: z.record(z.string(), z.object({ id: uuidSchema, decision: z.string(), by_current_user: z.boolean(), reviewed_violations: z.array(reviewedViolationSchema).nullable().optional(), notes: z.string().optional() })),
  evidence_reviewed: z.boolean(), affidavit_finalised: z.boolean(), closed: z.boolean(),
  testimonies: z.array(z.object({ id: uuidSchema, text: z.string().nullable(), platform: z.string().nullable(), has_attachment: z.boolean() })),
  evidence: z.array(z.object({ id: uuidSchema, kind: z.string(), context: z.string().nullable(), status: z.string(), filename: z.string().nullable() })),
  messages: z.array(z.object({ text: z.string(), at: z.string(), from_me: z.boolean() })), unread_conversations: z.number(),
});
export const assignmentReviewInput = z.object({ case_hash_key: z.string().max(64), assignment_revision: z.string().max(36).nullable() }).strict();
export const dashboardSchema = z.object({ generated_at: z.string().datetime({ offset: true }), attention_total: z.number().int().nonnegative(), assessments_pending: z.number().int().nonnegative(), active: z.number(), high_priority: z.number(), pending_review: z.number(), unread_messages: z.number(),
  evidence_pending: z.number(), drafts_ready: z.number(), drafts_pending: z.number(), attention: z.array(organisationCase.extend({ reviewed_issue: z.string().nullable(), has_unread: z.boolean() })),
  activities: z.array(z.object({ id: uuidSchema, case_id: uuidSchema, description: z.string(), at: z.string().datetime({ offset: true }) })) });
export type LegalDetail = z.infer<typeof legalDetailSchema>;
export type LegalPage = z.infer<typeof legalPageSchema>;
export type LegalSummary = z.infer<typeof legalSummary>;
