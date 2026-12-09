// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ReportFeedbackButton } from "./report-feedback-button";
vi.mock("next/navigation", () => ({ usePathname: () => "/survivor/dashboard" }));
vi.mock("@/features/feedback/client", () => ({ feedbackRequest: vi.fn() }));
import { feedbackRequest } from "@/features/feedback/client";
const id = "11000000-0000-4000-8000-000000000001";
const ticket = { id, reference: "FDB-1100000000", title: "Broken upload", category: "bug", dashboard: "survivor", status: "new", created_at: "2026-10-23T10:00:00Z", updated_at: "2026-10-23T10:00:00Z", assignee_id: null, description: "The evidence upload did not finish.", page_path: "/survivor/dashboard", app_version: "test", reporter_label: "Tester", reporter_id: id, assignee_label: null, can_manage: false, screenshots: [], entries: [] };
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
describe("shared feedback form", () => {
  it("submits real form data with a screenshot and current dashboard context", async () => {
    vi.mocked(feedbackRequest).mockResolvedValue(ticket);
    render(<ReportFeedbackButton dashboard="survivor" />);
    fireEvent.click(screen.getByRole("button", { name: "Report an issue" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Broken upload" } });
    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: ticket.description } });
    fireEvent.change(screen.getByLabelText("Add screenshots"), { target: { files: [new File(["image"], "screen.png", { type: "image/png" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Submit feedback" }));
    await screen.findByText("Feedback received");
    const body = vi.mocked(feedbackRequest).mock.calls[0][1]?.body as FormData;
    expect(JSON.parse(body.get("metadata") as string)).toMatchObject({ dashboard: "survivor", page_path: "/survivor/dashboard", title: "Broken upload" });
    expect(body.getAll("screenshots")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "View feedback" })).toHaveAttribute("href", `/survivor/feedback?scope=mine&ticket=${id}`);
  });
  it("keeps text and the same request reference after a failed submission", async () => {
    vi.mocked(feedbackRequest).mockRejectedValueOnce(new Error("Storage unavailable")).mockResolvedValue(ticket);
    render(<ReportFeedbackButton dashboard="survivor" />);
    fireEvent.click(screen.getByRole("button", { name: "Report an issue" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Broken upload" } });
    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: ticket.description } });
    fireEvent.click(screen.getByRole("button", { name: "Submit feedback" }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("What happened?")).toHaveValue(ticket.description);
    fireEvent.click(screen.getByRole("button", { name: "Submit feedback" }));
    await waitFor(() => expect(feedbackRequest).toHaveBeenCalledTimes(2));
    const calls = vi.mocked(feedbackRequest).mock.calls.map(call => JSON.parse((call[1]?.body as FormData).get("metadata") as string));
    expect(calls[0].request_id).toBe(calls[1].request_id);
  });
  it("rejects unsupported attachments before submitting", async () => {
    render(<ReportFeedbackButton dashboard="lawyer" />);
    fireEvent.click(screen.getByRole("button", { name: "Report an issue" }));
    fireEvent.change(screen.getByLabelText("Add screenshots"), { target: { files: [new File(["pdf"], "case.pdf", { type: "application/pdf" })] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("PNG, JPEG or WebP");
    expect(feedbackRequest).not.toHaveBeenCalled();
  });
});

it("keeps the page action labelled on mobile and distinguishes it from the header action", () => {
  render(<><ReportFeedbackButton dashboard="survivor" /><ReportFeedbackButton dashboard="survivor" placement="page" /></>);
  const buttons = screen.getAllByRole("button", { name: "Report an issue" });
  expect(buttons).toHaveLength(2);
  expect(buttons[1]).toHaveClass("bg-primary");
  expect(buttons[1].querySelector("span")).not.toHaveClass("hidden");
  fireEvent.click(buttons[1]);
  expect(screen.getByRole("dialog")).toBeVisible();
  expect(screen.getByLabelText("Title")).toHaveAttribute("name", "title");
});

it("uses unique field IDs for the two feedback entry points", async () => {
  render(<><ReportFeedbackButton dashboard="organisation" /><ReportFeedbackButton dashboard="organisation" placement="page" /></>);
  const buttons = screen.getAllByRole("button", { name: "Report an issue" });
  fireEvent.click(buttons[0]);
  const headerId = screen.getByLabelText("Title").id;
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByLabelText("Title")).not.toBeInTheDocument());
  fireEvent.click(buttons[1]);
  expect(screen.getByLabelText("Title").id).not.toBe(headerId);
});
