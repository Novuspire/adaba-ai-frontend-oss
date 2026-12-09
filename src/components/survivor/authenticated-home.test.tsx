// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthenticatedHome } from "./authenticated-home";
import type { Case } from "@/features/cases/types";
vi.mock("./pending-report-tasks", () => ({ PendingReportTasks: () => null }));
afterEach(cleanup);
it("counts submitted open cases separately from drafts and closed cases", () => {
  const cases = [
    { id: "draft", case_no: "DRAFT", status: "draft", action_needed: true, last_updated: "2026-10-19T11:00:00Z" },
    { id: "old", case_no: "OLD", status: "lawyer_assigned", action_needed: false, last_updated: "2026-10-18T10:00:00Z" },
    { id: "new", case_no: "NEW", status: "submitted", action_needed: false, last_updated: "2026-10-19T10:00:00Z" },
    { id: "closed", case_no: "CLOSED", status: "closed", action_needed: false, last_updated: "2026-10-19T09:00:00Z" },
  ] as Case[];
  render(<AuthenticatedHome alias="Fictional" cases={cases} />);
  expect(screen.getByRole("heading", { name: "Welcome back, Fictional" })).toBeInTheDocument();
  expect(screen.getByText(/You have/)).toHaveTextContent("You have 2 active cases.");
  expect(screen.getByText(/1 draft report is/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Safety and contact" })).toHaveAttribute("href", "/survivor/safety");
  const cards = screen.getByRole("region", { name: "Case overview" });
  expect(within(cards).getAllByText(/Case #/).map(e => e.textContent)).toEqual(["Case #NEW", "Case #OLD"]);
  expect(within(cards).queryByText("Case #DRAFT")).not.toBeInTheDocument();
});

it("uses a neutral greeting when no alias is set", () => {
  render(<AuthenticatedHome alias={null} cases={[]} />);
  expect(screen.getByRole("heading", { name: "Welcome back, there" })).toBeInTheDocument();
});
