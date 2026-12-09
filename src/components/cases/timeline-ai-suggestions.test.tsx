// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TimelineAISuggestions } from "./timeline-ai-suggestions";
const mocks = vi.hoisted(() => ({ request: vi.fn(), use: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
const preview = { preview_digest: "a".repeat(64), reduced_text: "Yesterday ⟦PRIVATE_1⟧ sent a message. Last month it began.", timeline_version: 3, fictional_only: true };
const result = { timeline_version: 3, cached: false, events: [{ id: "event-1", text: "Last month it began.", reported_time: "Last month", order_uncertain: false }] };
afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());
it("requires review and fictional confirmation, then waits for adoption before changing the timeline", async () => {
  mocks.request.mockResolvedValueOnce(preview).mockResolvedValueOnce(result);
  render(<TimelineAISuggestions caseId="fictional-case" disabled={false} onUse={mocks.use} />);
  await userEvent.click(screen.getByRole("button", { name: "Find events in my story" }));
  expect(await screen.findByLabelText("Reduced story shared with CFA")).toHaveTextContent("PRIVATE_1");
  expect(screen.getByRole("button", { name: "Reviewed — suggest events" })).toBeDisabled();
  expect(mocks.request).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByLabelText("This is a fictional test story."));
  await userEvent.click(screen.getByRole("button", { name: "Reviewed — suggest events" }));
  await screen.findByText("Review suggested events");
  expect(mocks.use).not.toHaveBeenCalled();
  const payload = JSON.parse(mocks.request.mock.calls[1][1].body);
  expect(payload).toMatchObject({ preview_digest: preview.preview_digest, reviewed_reduced_copy: true, fictional_test: true });
  expect(payload).not.toHaveProperty("story");
  await userEvent.click(screen.getByRole("button", { name: "Use these suggestions" }));
  expect(mocks.use).toHaveBeenCalledWith(result.events, 3, undefined);
});
it("requires a new preview when additional names are hidden", async () => {
  mocks.request.mockResolvedValue(preview);
  render(<TimelineAISuggestions caseId="fictional-case" disabled={false} onUse={mocks.use} />);
  await userEvent.click(screen.getByRole("button", { name: "Find events in my story" }));
  await screen.findByLabelText("Reduced story shared with CFA");
  await userEvent.click(screen.getByLabelText("This is a fictional test story."));
  await userEvent.type(screen.getByLabelText("Other names or details to hide (optional)"), "Daniel, Sample Street");
  expect(screen.getByRole("button", { name: "Reviewed — suggest events" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Update private preview" }));
  await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(2));
  expect(JSON.parse(mocks.request.mock.calls[1][1].body).hide_terms).toEqual(["Daniel", "Sample Street"]);
});
it("keeps manual events available after a provider error without adopting anything", async () => {
  mocks.request.mockResolvedValueOnce(preview).mockRejectedValueOnce(new Error("Suggestions could not be prepared safely."));
  render(<TimelineAISuggestions caseId="fictional-case" disabled={false} onUse={mocks.use} />);
  await userEvent.click(screen.getByRole("button", { name: "Find events in my story" }));
  await screen.findByLabelText("Reduced story shared with CFA");
  await userEvent.click(screen.getByLabelText("This is a fictional test story."));
  await userEvent.click(screen.getByRole("button", { name: "Reviewed — suggest events" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("could not be prepared safely");
  expect(mocks.use).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
});

it("automatically generates for recorded step-one consent without claiming a privacy review", async () => {
  mocks.request.mockResolvedValueOnce({ ...preview, fictional_only: false, automatic_allowed: true }).mockResolvedValueOnce(result);
  render(<TimelineAISuggestions automatic caseId="fictional-case" disabled={false} onUse={mocks.use} />);
  await waitFor(() => expect(mocks.use).toHaveBeenCalledWith(result.events, 3, undefined));
  expect(JSON.parse(mocks.request.mock.calls[1][1].body).reviewed_reduced_copy).toBe(false);
});
it("does not send a story automatically without recorded step-one consent", async () => {
  mocks.request.mockResolvedValueOnce({ ...preview, automatic_allowed: false });
  render(<TimelineAISuggestions automatic caseId="fictional-case" disabled={false} onUse={mocks.use} />);
  await screen.findByRole("link", { name: "Review your choices" });
  expect(mocks.request).toHaveBeenCalledTimes(1);
  expect(mocks.use).not.toHaveBeenCalled();
});
