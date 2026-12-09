import type { OrganisationOverview } from "@/features/organisation-overview/schemas";
export const overviewFixture: OrganisationOverview = {
  generated_at: "2026-10-19T10:00:00Z",
  counts: { new_submissions: 7, awaiting_assignment: 6, active: 12, closed: 2,
    survivor_accounts: 24, accounts_without_reports: 8, draft_reports: 3 },
  awaiting_cases: [{ id: "11111111-1111-4111-8111-111111111111", case_no: "FICTIONAL-001", alias: "Fictional alias",
    issue_type: null, suggested_issue: null, submitted_at: null, priority: null, consent_recorded: true, lawyer_sharing_allowed: true }],
  lawyer_workload: [{ id: "22222222-2222-4222-8222-222222222222", name: "Fictional Lawyer", active_cases: 4, verified: false }],
  attention: [{ case_id: "11111111-1111-4111-8111-111111111111", case_no: "FICTIONAL-001", reason: "assessment_failed", updated_at: "2026-10-19T09:00:00Z" }],
};
