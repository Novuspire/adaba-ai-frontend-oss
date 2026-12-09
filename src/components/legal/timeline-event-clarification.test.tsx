// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn() }));
vi.mock("@/features/case-messaging/api", () => ({ fetchCaseThread: mocks.fetch, sendCaseMessage: mocks.send }));
import { TimelineEventClarification } from "./timeline-event-clarification";
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it("sends the saved event identity and version, retains failed questions, and reuses the retry ID", async () => {
  mocks.fetch.mockResolvedValue({ assignment_token: "case:lawyer:current", can_send: true, reason: null });
  mocks.send.mockRejectedValueOnce(new Error("The timeline changed. Reload before requesting clarification.")).mockResolvedValue({});
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TimelineEventClarification caseId="fictional-case" event={{ id: "survivor-event", text: "Fictional profile was copied.", reported_time: "25 November" }} version={3} assessmentId={null} /></QueryClientProvider>);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /Request clarification about/ }));
  await user.type(screen.getByRole("textbox"), "Who first noticed the profile?");
  const send = screen.getByRole("button", { name: "Send clarification request" });
  await waitFor(() => expect(send).toBeEnabled());
  await user.click(send);
  await screen.findByText("The timeline changed. Reload before requesting clarification.");
  expect(screen.getByRole("textbox")).toHaveValue("Who first noticed the profile?");
  await user.click(send);
  await screen.findByText("Clarification sent. The survivor can reply in case messages.");
  const first = mocks.send.mock.calls[0][1];
  expect(first).toMatchObject({ kind: "clarification", timeline_version: 3, timeline_event_id: "survivor-event", assessment_id: null, assignment_token: "case:lawyer:current" });
  expect(mocks.send.mock.calls[1][1].request_id).toBe(first.request_id);
});
