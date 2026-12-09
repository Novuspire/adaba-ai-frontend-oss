// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { CaseEvidenceTab } from "./case-evidence-tab";
import { fictionalReport } from "@/test/fixtures/report";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/features/evidence/api", () => ({ postEvidence: async (_id: string, input: { client_id: string; link: string }) => ({ id: input.client_id, link: input.link, variant: "link", status: "under_review", date_added: "2026-10-26T10:00:00Z" }) }));
afterEach(cleanup);
it("adds evidence from a submitted case and preserves existing evidence", async () => {
  render(<CaseEvidenceTab report={{ ...fictionalReport, status: "submitted", evidences: [{ id: "old", case_id: fictionalReport.id, link: "https://example.com/original", variant: "link", status: "accepted", date_added: "2026-10-25T10:00:00Z" }] }} />);
  await userEvent.click(screen.getByRole("button", { name: "Add evidence" }));
  await userEvent.type(screen.getByRole("textbox", { name: "Evidence URL or social media link" }), "https://example.com/new");
  await userEvent.click(screen.getByRole("button", { name: /^Add link$/ }));
  await userEvent.click(screen.getByRole("button", { name: "Save evidence" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved to this report"));
  expect(screen.getByText("https://example.com/original")).toBeInTheDocument();
  expect(screen.getByText("https://example.com/new")).toBeInTheDocument();
});
it.each(["closed", "court_ready"] as const)("does not offer uploads for %s cases", status => {
  render(<CaseEvidenceTab report={{ ...fictionalReport, status }} />);
  expect(screen.queryByRole("button", { name: "Add evidence" })).not.toBeInTheDocument();
  expect(screen.getByText(/Evidence uploads are unavailable/)).toBeInTheDocument();
});
