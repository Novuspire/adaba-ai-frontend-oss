// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LiveCaseDetailPage } from "./live-case-detail-page";
import { CasesPage } from "./cases-page";
import { caseSchema } from "@/features/cases/schemas";
import { toCaseListItem } from "@/features/cases/presentation";
vi.mock("@/components/messaging/case-conversation", () => ({ CaseConversation: ({ caseId }: { caseId: string }) => <div>Saved messages for {caseId}</div> }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn(async () => ({ version: 0, assessment_id: null, status: "ai_draft", can_edit: true, newer_ai_draft: false, ordering_confidence: "uncertain", ordering_reason: "Review sequence", events: [{ id: "event-1", text: "A saved fictional account from the database.", reported_time: "2026-10-16" }] })) }));
vi.mock("@/components/cases/case-story-editor", () => ({ CaseStoryEditor: () => <div>Story updates</div> }));
vi.mock("@/components/survivor/pending-report-tasks", () => ({ PendingReportTasks: () => null }));
vi.mock("./submit-draft-report", () => ({ SubmitDraftReport: () => <button>Submit report</button> }));
afterEach(cleanup);
const record = caseSchema.parse({ id: "b0bd809d-4b24-4eba-a26c-4156fd364796", case_no: "2610-938286", status: "lawyer_assigned", date_added: "2026-10-18T10:00:00Z", last_updated: "2026-10-19T12:00:00Z", lawyer_sharing_allowed: true,
  testimonies: [{ id: "a0bd809d-4b24-4eba-a26c-4156fd364796", text: "A saved fictional account from the database.", date_added: "2026-10-18T10:00:00Z", additional_context: { reported_date: "2026-10-16" } }],
  evidences: [{ id: "c0bd809d-4b24-4eba-a26c-4156fd364796", case_id: "b0bd809d-4b24-4eba-a26c-4156fd364796", variant: "document", status: "under_review", date_added: "2026-10-18T10:00:00Z", context: "A real saved context", media: { id: "d0bd809d-4b24-4eba-a26c-4156fd364796", original_filename: "fictional-real-upload.pdf", mime_type: "application/pdf", date_added: "2026-10-18T10:00:00Z" } }] });
it("retains original list filters, summary and real UUID case links", () => {
  render(<CasesPage initialCases={[toCaseListItem(record), toCaseListItem({ ...record, id: "e0bd809d-4b24-4eba-a26c-4156fd364796", status: "draft" })]} />);
  expect(screen.getByRole("group", { name: "Filter cases" })).toBeInTheDocument();
  expect(screen.getByRole("searchbox", { name: "Search case ID" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /View case/ })[0]).toHaveAttribute("href", `/survivor/cases/${record.id}`);
  expect(screen.queryByText(record.testimonies[0].text!)).not.toBeInTheDocument();
});
it("all six original tabs show this case's saved records instead of mock content", async () => {
  const user = userEvent.setup(); render(<QueryClientProvider client={new QueryClient()}><LiveCaseDetailPage report={record} viewerId="owner" advisorName="Assigned Test Lawyer" survivorAlias="Bluebird" /></QueryClientProvider>);
  expect(screen.getByText("Your alias")).toBeInTheDocument();
  expect(screen.getByText("Bluebird")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Name for legal documents" })).toBeInTheDocument();
  for (const label of ["Overview", "Messages", "My Testimony", "Timeline", "Evidence", "Documents"]) expect(screen.getByRole("tab", { name: label })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /View messages|Message your lawyer/ }));
  await waitFor(() => expect(screen.getByText(`Saved messages for ${record.id}`)).toBeInTheDocument());
  await user.click(screen.getByRole("tab", { name: "My Testimony" }));
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Your testimony transcript" })).toHaveValue(record.testimonies[0].text));
  expect(screen.queryByText(/00:47/)).not.toBeInTheDocument();
  await user.click(screen.getByRole("tab", { name: "Timeline" }));
  await waitFor(() => expect(screen.getByText("2026-10-16")).toBeInTheDocument());
  expect(screen.getAllByText(record.testimonies[0].text!).length).toBeGreaterThan(0);
  await user.click(screen.getByRole("tab", { name: /^Evidence$/ }));
  await waitFor(() => expect(screen.getByText("fictional-real-upload.pdf")).toBeInTheDocument());
  expect(screen.queryByText("instagram_profile_capture.png")).not.toBeInTheDocument();
  await user.click(within(screen.getByRole("tablist", { name: "Case sections" })).getByRole("tab", { name: "Documents" }));
  await waitFor(() => expect(screen.getByText("No documents have been shared with you yet.")).toBeInTheDocument());
  expect(screen.queryByRole("region", { name: "Name for legal documents" })).not.toBeInTheDocument();
  expect(screen.queryByText("Affidavit_Copy.pdf")).not.toBeInTheDocument();
});

it("opens a message notification directly in the saved conversation", () => {
 render(<QueryClientProvider client={new QueryClient()}><LiveCaseDetailPage report={record} viewerId="owner" advisorName="Assigned Test Lawyer" initialTab="messages" /></QueryClientProvider>);
 expect(screen.getByRole("tab", { name: "Messages" })).toHaveAttribute("aria-selected", "true");
 expect(screen.getByText(`Saved messages for ${record.id}`)).toBeVisible();
});

it("updates advisor, stage, latest event and AI draft from a refreshed snapshot", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
  render(<QueryClientProvider client={client}><LiveCaseDetailPage report={record} viewerId="owner" advisorName="Original Lawyer" initialSnapshot={{ summary_status: "generating" }} /></QueryClientProvider>);
  expect(screen.getByText("Original Lawyer")).toBeInTheDocument();
  expect(screen.getByText("Preparing AI draft…")).toBeInTheDocument();
  await act(async () => { client.setQueryData(["survivor-case-snapshot", record.id, "owner"], { record: { ...record, status: "court_ready" }, workspace: { status: "court_ready", action_needed: false, advisor: { name: "Replacement Lawyer" }, submitted_at: record.submitted_at ?? null, latest_update: { text: "Your assigned lawyer sent you a message.", at: "2026-11-02T10:00:00Z" }, summary_status: "ready", case_snapshot: "The report describes unwanted messages." } }); });
  expect(await screen.findByText("Replacement Lawyer")).toBeInTheDocument();
  expect(screen.queryByText("Original Lawyer")).not.toBeInTheDocument();
  expect(screen.getByText("Your assigned lawyer sent you a message.")).toBeInTheDocument();
  expect(screen.getByText(/Your case is ready for the next legal step/)).toBeInTheDocument();
  expect(screen.getByText("AI draft: The report describes unwanted messages.")).toBeInTheDocument();
  expect(screen.queryByText(record.testimonies[0].text!)).not.toBeInTheDocument();
});
