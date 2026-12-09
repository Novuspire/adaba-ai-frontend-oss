// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";

import { caseForUi } from "@/features/legal-workspace/adapters";
import { readLegalCasesInput } from "@/features/legal-workspace/navigation";
import { legalDetailSchema } from "@/features/legal-workspace/schemas";
import { legalOverviewFixture } from "@/test/fixtures/legal-overview";
import { LawyerCaseProgress } from "./lawyer-case-progress";

const entry = legalOverviewFixture.attention[0];
const detail = legalDetailSchema.parse({
  id: entry.id, viewer_id: entry.assigned_lawyer_id, case: { ...entry, assignment_reviewed: false, triage_reviewed: false, draft_ready: false },
  case_hash_key: "", assignment_revision: null, assignment_reviewed: false, assessment: { status: "not_requested", assessment: null },
  reviews: {}, evidence_reviewed: true, affidavit_finalised: false, closed: false,
  testimonies: [], evidence: [], messages: [], unread_conversations: 0,
});
const listInput = readLegalCasesInput({ sort: "reported" });

afterEach(cleanup);

it("shows one instruction and takes lawyers to the relevant case tab", async () => {
  render(<LawyerCaseProgress detail={detail} completed={caseForUi(detail.case, detail).progress!} listInput={listInput} />);
  expect(screen.getByRole("button", { name: "Case reviewed" })).toHaveAttribute("aria-current", "step");
  expect(screen.getByText(/Then select Mark case reviewed/)).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Evidence review" }));
  expect(screen.getByText(/Accept each item.*Mark evidence verified/)).toBeVisible();
  expect(screen.queryByText(/Then select Mark case reviewed/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open Evidence" })).toHaveAttribute("href", `/legal/cases/${detail.id}?sort=reported&tab=evidence`);
});

it("points to evidence verification after individual reviews and advances once verified", () => {
  const assigned = { ...detail, assignment_reviewed: true };
  const { rerender } = render(<LawyerCaseProgress detail={assigned} completed={caseForUi(assigned.case, assigned).progress!} listInput={listInput} />);
  expect(screen.getByRole("button", { name: "Evidence review" })).toHaveAttribute("aria-current", "step");

  const verified = { ...assigned, case: { ...assigned.case, status: "evidence_verified" } };
  rerender(<LawyerCaseProgress detail={verified} completed={caseForUi(verified.case, verified).progress!} listInput={listInput} />);
  expect(screen.getByRole("button", { name: "Evidence review, complete" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Court ready" })).toHaveAttribute("aria-current", "step");
});
