// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { CasesPage } from "./cases-page";
import { CaseDetailHeader } from "./case-detail-header";
import { CaseOverviewPanels } from "./case-overview-panels";
import { toCaseListItem, toCaseDetail, survivorStatus } from "@/features/cases/presentation";
import { fictionalReport } from "@/test/fixtures/report";
import type { CaseStatus } from "@/features/cases/types";
vi.mock("@/components/survivor/pending-report-tasks", () => ({ PendingReportTasks: () => null }));
afterEach(cleanup);
const cases = (["court_ready", "evidence_verified", "lawyer_assigned", "closed"] as CaseStatus[]).map((status, i) => ({ ...fictionalReport, id: `10000000-0000-4000-8000-00000000000${i}`, case_no: `REAL-${i}`, status, lawyer_sharing_allowed: true, action_needed: i === 2 }));
it("real database states retain the designed labels, attention highlight and working filters", async () => {
  render(<CasesPage initialCases={cases.map(toCaseListItem)} />);
  expect(screen.getAllByText("Court Ready").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Evidence Verified").length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Review request" })).toHaveAttribute("href", `/survivor/cases/${cases[2].id}?tab=messages`);
  await userEvent.click(screen.getByRole("button", { name: "Needs attention" }));
  expect(screen.getByText("CASE #REAL-2")).toBeInTheDocument();
  expect(screen.queryByText("CASE #REAL-0")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Closed" }));
  expect(screen.getByText("CASE #REAL-3")).toBeInTheDocument();
  expect(screen.queryByText("CASE #REAL-2")).not.toBeInTheDocument();
});
it("an information request does not pretend evidence has been verified and is actionable in overview", async () => {
  const detail = toCaseDetail(cases[2], "Assigned Lawyer");
  const onMessages = vi.fn();
  render(<><CaseDetailHeader caseDetail={detail} /><CaseOverviewPanels caseDetail={detail} onMessages={onMessages} /></>);
  expect(screen.getByLabelText("Case progress: Lawyer Assigned")).toBeInTheDocument();
  expect(screen.getByText("Action needed · 3/6")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  expect(onMessages).toHaveBeenCalledTimes(1);
});
it("stage-specific language describes verified evidence, court readiness and closure truthfully", () => {
  expect(survivorStatus(cases[0])).toMatch(/court ready/);
  expect(survivorStatus(cases[1])).toMatch(/evidence has been reviewed/);
  expect(toCaseDetail(cases[3]).nextSteps).toMatch(/closed.*saved records/);
});
