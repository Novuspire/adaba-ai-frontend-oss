// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CaseChronology } from "./case-chronology";
import { browserApiRequest } from "@/lib/api/browser";
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn() }));
vi.mock("@/components/survivor/cases/timeline/timeline-event-card", () => ({ TimelineEventCard: ({ event }: { event: { description: string } }) => <li>{event.description}</li> }));
afterEach(cleanup);
const data = { version: 0, assessment_id: null, status: "ai_draft", can_edit: true, newer_ai_draft: false, ordering_confidence: "uncertain", ordering_reason: "Sequence needs review", events: [{ id: "a", text: "Later event", reported_time: null }, { id: "b", text: "Earlier event", reported_time: "Monday" }] };
function show() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><CaseChronology caseId="test-case" /></QueryClientProvider>); }
describe("Case chronology", () => {
  it("persists reordered events with version protection and confirms without requiring evidence", async () => {
    vi.mocked(browserApiRequest).mockReset().mockResolvedValueOnce(data).mockResolvedValueOnce({ ...data, version: 1, status: "survivor_confirmed", ordering_confidence: "human_reviewed", events: [...data.events].reverse() });
    const user = userEvent.setup(); show();
    await user.click(await screen.findByRole("button", { name: "Correct timeline" }));
    await user.click(screen.getByRole("button", { name: "Move event 2 earlier" }));
    await user.click(screen.getByRole("button", { name: "Confirm timeline as remembered" }));
    await screen.findByText("Your timeline has been confirmed.");
    const call = vi.mocked(browserApiRequest).mock.calls[1];
    expect(JSON.parse(call[1]?.body as string)).toMatchObject({ expected_version: 0, status: "survivor_confirmed", events: [{ id: "b" }, { id: "a" }] });
  });
  it("retains edits when a stale save fails", async () => {
    vi.mocked(browserApiRequest).mockReset().mockResolvedValueOnce(data).mockRejectedValueOnce(new Error("The timeline changed. Reload before saving."));
    const user = userEvent.setup(); show();
    await user.click(await screen.findByRole("button", { name: "Correct timeline" }));
    await user.type(screen.getAllByRole("textbox", { name: "What happened" })[0], " corrected");
    await user.click(screen.getByRole("button", { name: "Save private draft" }));
    await screen.findByText("The timeline changed. Reload before saving.");
    expect(screen.getAllByRole("textbox", { name: "What happened" })[0]).toHaveValue("Later event corrected");
  });
  it("shows reviewers the saved timeline without editing controls", async () => {
    vi.mocked(browserApiRequest).mockReset().mockResolvedValue({ ...data, can_edit: false }); show();
    await screen.findByText("Later event");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Correct timeline" })).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Confirm timeline as remembered" })).not.toBeInTheDocument();
  });
});
