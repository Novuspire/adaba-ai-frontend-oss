// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SubmitDraftReport } from "./submit-draft-report";
const mocks = vi.hoisted(() => ({ request: vi.fn(), submit: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("@/features/cases/api", () => ({ postCaseSubmission: mocks.submit }));
const draft = { version: 3, can_edit: true, current_text: "Earlier story.", pending_text: "Fictional saved update.", confirmed: false, history: [] };
const confirmed = { ...draft, version: 4, current_text: draft.pending_text, pending_text: null, confirmed: true };
function mount() { render(<QueryClientProvider client={new QueryClient()}><SubmitDraftReport caseId="sample-case" /></QueryClientProvider>); }
afterEach(cleanup);
beforeEach(() => vi.resetAllMocks());
it("reviews the saved words and confirms their version before submitting", async () => {
  mocks.request.mockResolvedValueOnce(draft).mockResolvedValueOnce(confirmed);
  mocks.submit.mockResolvedValue({});
  mount();
  await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
  expect(await screen.findByLabelText("Story to submit")).toHaveTextContent(draft.pending_text);
  expect(mocks.submit).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Confirm and submit" }));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/survivor/cases/sample-case"));
  expect(JSON.parse(mocks.request.mock.calls[1][1].body)).toMatchObject({ expected_version: 3, text: draft.pending_text, confirm: true });
  expect(mocks.submit).toHaveBeenCalledWith("sample-case");
});
it("keeps the draft and uses the new confirmed version when retrying submission", async () => {
  mocks.request.mockResolvedValueOnce(draft).mockResolvedValueOnce(confirmed).mockResolvedValueOnce({ ...confirmed, version: 5 });
  mocks.submit.mockRejectedValueOnce(new Error("Service unavailable. Try again.")).mockResolvedValueOnce({});
  mount();
  await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
  await screen.findByLabelText("Story to submit");
  await userEvent.click(screen.getByRole("button", { name: "Confirm and submit" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
  expect(mocks.push).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Confirm and submit" }));
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(JSON.parse(mocks.request.mock.calls[2][1].body).expected_version).toBe(4);
});
it("never submits if story confirmation fails", async () => {
  mocks.request.mockResolvedValueOnce(draft).mockRejectedValueOnce(new Error("Your story changed. Reload it."));
  mount();
  await userEvent.click(screen.getByRole("button", { name: "Submit report" }));
  await screen.findByLabelText("Story to submit");
  await userEvent.click(screen.getByRole("button", { name: "Confirm and submit" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your story changed");
  expect(mocks.submit).not.toHaveBeenCalled();
});
