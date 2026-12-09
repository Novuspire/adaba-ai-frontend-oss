import type { Case } from "@/features/cases/types";
export const fictionalReport: Case = {
  id: "00000000-0000-4000-8000-000000000101", case_no: "FICTIONAL-101", status: "draft",
  action_needed: false, lawyer_sharing_allowed: false, audit_logs: [], evidences: [], documents: [],
  date_added: "2026-10-05T10:00:00Z", last_updated: "2026-10-05T10:00:00Z",
  testimonies: [{ id: "00000000-0000-4000-8000-000000000102", text: "A fictional person sent repeated unwanted messages.",
    additional_context: { platforms: ["WhatsApp"], reported_date: null, involved_people: "Unknown person", is_recurring: "yes" },
    date_added: "2026-10-05T10:00:00Z" }],
};
