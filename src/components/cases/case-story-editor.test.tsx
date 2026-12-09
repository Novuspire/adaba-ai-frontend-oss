// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CaseStoryEditor } from "./case-story-editor";
const mocks = vi.hoisted(() => ({ request: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
const initial = { version: 3, can_edit: true, current_text: "An earlier fictional account.", pending_text: null, confirmed: true, history: [] };
function mount(readOnly = false) { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><CaseStoryEditor caseId="fictional-case" readOnly={readOnly} /></QueryClientProvider>); }
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); });
it("saves additions privately and resumes the full draft without publishing", async () => {
  mocks.request.mockResolvedValueOnce(initial).mockResolvedValueOnce({ ...initial, version: 4, pending_text: "An earlier fictional account.\n\nI remembered a second event.", confirmed: false });
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Add to my story" }));
  await userEvent.type(screen.getByRole("textbox"), "I remembered a second event.");
  await userEvent.click(screen.getByRole("button", { name: "Save private draft" }));
  await screen.findByRole("button", { name: "Continue my draft" });
  const body = JSON.parse(mocks.request.mock.calls[1][1].body);
  expect(body).toEqual({ expected_version: 3, text: "An earlier fictional account.\n\nI remembered a second event.", kind: "addition", confirm: false });
  expect(mocks.refresh).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Continue my draft" }));
  expect(screen.getByRole("textbox")).toHaveValue(body.text);
});
it("confirms a correction and retains typed words if a stale save is rejected", async () => {
  mocks.request.mockResolvedValueOnce(initial).mockRejectedValueOnce(new Error("Your story changed in another window."));
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Correct something" }));
  await userEvent.clear(screen.getByRole("textbox"));
  await userEvent.type(screen.getByRole("textbox"), "A corrected fictional date.");
  await userEvent.click(screen.getByRole("button", { name: "Confirm and share update" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("another window");
  expect(screen.getByRole("textbox")).toHaveValue("A corrected fictional date.");
  mocks.request.mockResolvedValueOnce({ ...initial, version: 4, current_text: "A corrected fictional date." });
  await userEvent.click(screen.getByRole("button", { name: "Confirm and share update" }));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(JSON.parse(mocks.request.mock.calls[2][1].body).confirm).toBe(true);
});
it("keeps reviewer history read only", async () => {
  mocks.request.mockResolvedValueOnce({ ...initial, can_edit: false, history: [{ version: 1, text: "Original words preserved.", confirmed: true, kind: "original", saved_at: "2026-10-26T10:00:00Z" }] });
  mount(true);
  expect(await screen.findByText("Story history")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add to my story" })).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.getByText("Original words preserved.")).toBeInTheDocument();
});
