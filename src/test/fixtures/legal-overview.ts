import type { z } from "zod";
import { dashboardSchema, type LegalDetail } from "@/features/legal-workspace/schemas";
export const legalOverviewFixture: z.infer<typeof dashboardSchema> = {
  generated_at: "2026-10-19T10:00:00Z", active: 12, high_priority: 2, pending_review: 7, unread_messages: 3,
  evidence_pending: 4, drafts_ready: 2, drafts_pending: 1, assessments_pending: 5, attention_total: 11,
  attention: [{ id: "11111111-1111-4111-8111-111111111111", case_no: "FICTIONAL-001", alias: "Fictional alias", survivor_alias: null,
    issue_type: null, suggested_issue: "Fictional unwanted contact", reviewed_issue: "Fictional reviewed issue", has_unread: true,
    summary: "The survivor reported unwanted contact. The messages continued after they asked for them to stop.",
    summary_origin: "assessment", case_snapshot: "The survivor reported unwanted contact.", summary_status: "ready",
    submitted_at: null, created_at: "2026-10-19T09:00:00Z", updated_at: "2026-10-19T09:00:00Z",
    assigned_lawyer_id: "22222222-2222-4222-8222-222222222222", lawyer: "Fictional Lawyer", status: "lawyer_assigned", status_label: "Assigned", priority: null,
    evidence_count: 4, testimony_received: true, latest_update: { title: "Updated", description: "Updated", at: null }, activities: [],
    lawyer_sharing_allowed: true, consent_recorded: true, assessment_context: {}, assessment_status: "complete" }],
  activities: [{ id: "33333333-3333-4333-8333-333333333333", case_id: "11111111-1111-4111-8111-111111111111", description: "Document review saved — Case FICTIONAL-001", at: "2026-10-19T09:00:00Z" }],
};

const sourceId = "Fictional Cedar Rule (cfa://private/file-example)";
const sourceVersion = "2025 edition:" + "a".repeat(64);
export const legalCitationFixture: NonNullable<LegalDetail["assessment"]["assessment"]> = {
  id: "44444444-4444-4444-8444-444444444444",
  result: {
    timeline: [],
    possible_violations: [{
      category: "Fictional unwanted contact",
      reasoning: "The report describes repeated unwanted messages.",
      uncertainties: [],
      legal_references: [{ source_id: sourceId, source_version: sourceVersion, passage: "Fictional section 7. Repeated unwanted messages may be considered." }],
    }],
    retrieved_sources: [
      { source_id: sourceId, source_version: "2024 edition:" + "b".repeat(64), text: "Uncited older passage from the same document." },
      { source_id: sourceId, source_version: sourceVersion, text: "Fictional section 7. Repeated unwanted messages may be considered. Additional uncited context." },
      { source_id: "Fictional Elm Rule (cfa://private/other-file)", source_version: "2025 edition", text: "Retrieved but not cited in the draft." },
    ],
  },
};
