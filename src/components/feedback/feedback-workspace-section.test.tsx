// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackWorkspaceSection } from "./feedback-workspace-section";
import type { FeedbackDetail } from "@/features/feedback/schemas";
vi.mock("@/features/feedback/client", () => ({ feedbackRequest: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/survivor/feedback" }));
import { feedbackRequest } from "@/features/feedback/client";
const id = "11000000-0000-4000-8000-000000000001";
const ticket: FeedbackDetail = { id, reference: "FDB-1100000000", title: "Evidence preview", description: "My screenshot did not open when I clicked it.", category: "bug", dashboard: "survivor", status: "new", created_at: "2026-10-23T09:00:00Z", updated_at: "2026-10-23T09:00:00Z", assignee_id: null, page_path: "/survivor/cases", app_version: "test", reporter_label: "Fictional survivor", reporter_id: id, assignee_label: null, can_manage: false, screenshots: [], entries: [{ id, body: "Could you retry?", internal: false, kind: "reply", author_label: "Staff", created_at: "2026-10-23T09:10:00Z" }] };
const page = { items: [ticket], total: 1, offset: 0, limit: 25 };
afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());
describe("feedback workspace", () => {
  it.each(["survivor", "lawyer", "organisation"] as const)("opens the feedback form from the %s workspace", dashboard => {
    render(<FeedbackWorkspaceSection dashboard={dashboard} initialPage={{ ...page, items: [], total: 0 }} initialDetail={null} initialAssignees={[]} initialScope="mine" canManage={false} initialError={null} />);
    const section = screen.getByRole("heading", { name: "My feedback" }).closest("section")!;
    fireEvent.click(within(section).getByRole("button", { name: "Report an issue" }));
    expect(screen.getByRole("dialog", { name: "Report an issue" })).toBeVisible();
    expect(screen.getByLabelText("Title")).toBeVisible();
    expect(screen.getByLabelText("Add screenshots")).toBeInTheDocument();
  });

  it("refreshes the open conversation without losing an unsent reply", async () => {
    const updated = { ...ticket, entries: [...ticket.entries, { ...ticket.entries[0], id: "22000000-0000-4000-8000-000000000002", body: "New reply from staff" }] };
    vi.mocked(feedbackRequest).mockResolvedValueOnce(page).mockResolvedValueOnce(updated);
    render(<FeedbackWorkspaceSection dashboard="survivor" initialPage={page} initialDetail={ticket} initialAssignees={[]} initialScope="mine" canManage={false} initialError={null} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), { target: { value: "My unsent response" } });
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(screen.getByText("New reply from staff")).toBeVisible());
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("My unsent response");
    expect(feedbackRequest).toHaveBeenCalledWith(`/${id}`);
  });
  it("shows reporters their conversation without staff assignment or note controls", () => {
    render(<FeedbackWorkspaceSection dashboard="survivor" initialPage={page} initialDetail={ticket} initialAssignees={[]} initialScope="mine" canManage={false} initialError={null} />);
    expect(screen.getByText("Could you retry?")).toBeVisible();
    expect(screen.queryByRole("combobox", { name: "Assigned to" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Organization inbox" })).not.toBeInTheDocument();
  });
  it("persists staff status updates through the backend and refreshes the queue", async () => {
    vi.mocked(feedbackRequest).mockResolvedValueOnce({ ...ticket, can_manage: true, status: "in_progress" }).mockResolvedValueOnce(page);
    render(<FeedbackWorkspaceSection dashboard="organisation" initialPage={page} initialDetail={{ ...ticket, can_manage: true }} initialAssignees={[]} initialScope="inbox" canManage initialError={null} />);
    fireEvent.change(within(screen.getByRole("article")).getByRole("combobox", { name: "Status" }), { target: { value: "in_progress" } });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Status updated."));
    expect(feedbackRequest).toHaveBeenCalledWith(`/${id}`, expect.objectContaining({ method: "PATCH", body: JSON.stringify({ status: "in_progress" }) }));
    expect(feedbackRequest).toHaveBeenCalledTimes(2);
  });
});
