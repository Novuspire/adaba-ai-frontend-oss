import { describe, expect, it } from "vitest";
import { caseSchema } from "./schemas";
import { toCaseDetail, toCaseListItem } from "./presentation";
const record = caseSchema.parse({ id: "b0bd809d-4b24-4eba-a26c-4156fd364796", case_no: "2610-938286", status: "lawyer_assigned", date_added: "2026-10-18T10:00:00Z", last_updated: "2026-10-19T12:00:00Z", submitted_at: "2026-10-19T10:00:00Z" });
describe("survivor case presentation", () => {
  it("keeps UUID navigation identity separate from the human case number", () => {
    const item = toCaseListItem(record); expect(item.id).toBe(record.id); expect(item.caseNumber).toBe("2610-938286");
    expect(item.submittedAt).toBe("2026-10-19"); expect(item.status).toBe("lawyer_assigned");
  });
  it("attention does not advance the actual case progress to evidence verified", () => {
    const item = toCaseListItem({ ...record, status: "submitted", action_needed: true });
    expect(item.status).toBe("action_needed"); expect(item.progressStatus).toBe("submitted");
  });
  it("never fills missing advisor data with the mock lawyer", () => {
    expect(toCaseDetail({ ...record, status: "submitted" }).advisor.name).toBe("Not assigned yet");
    expect(toCaseDetail(record, "Real Assigned Lawyer").advisor.name).toBe("Real Assigned Lawyer");
    expect(toCaseListItem({ ...record, status: "draft" }).dateLabel).toBe("Saved");
  });
});
