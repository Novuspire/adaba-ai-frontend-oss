// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { CaseProgressActions } from "./case-progress-actions";
const mocks = vi.hoisted(() => ({ request: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const state = { status: "evidence_verified", action_needed: false, updated_at: "2026-11-16T10:00:00Z", actions: ["mark_court_ready", "close"] };
function renderActions() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><CaseProgressActions caseId="10000000-0000-4000-8000-000000000001" /></QueryClientProvider>); }
it("requires an explicit document-review confirmation before marking court ready", async () => {
  mocks.request.mockResolvedValueOnce(state).mockResolvedValueOnce({ ...state, status: "court_ready", actions: ["close"] });
  renderActions();
  await userEvent.click(await screen.findByRole("button", { name: "Mark court ready" }));
  await userEvent.type(screen.getByRole("textbox"), "Fictional documents have been reviewed.");
  expect(screen.getByRole("button", { name: "Mark court ready" })).toBeDisabled();
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "Mark court ready" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Case progress saved"));
  expect(JSON.parse(mocks.request.mock.calls[1][1].body)).toMatchObject({ action: "mark_court_ready", documents_reviewed: true, expected_updated_at: state.updated_at });
});
it("preserves the note when saving fails and offers refresh", async () => {
  mocks.request.mockResolvedValueOnce(state).mockRejectedValueOnce(new Error("The case changed. Refresh before saving your decision."));
  renderActions();
  await userEvent.click(await screen.findByRole("button", { name: "Close case" }));
  await userEvent.type(screen.getByRole("textbox"), "Fictional closure requested.");
  await userEvent.click(screen.getByRole("button", { name: "Close case" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("case changed");
  expect(screen.getByRole("textbox")).toHaveValue("Fictional closure requested.");
  expect(screen.getByRole("button", { name: "Refresh case" })).toBeInTheDocument();
});
