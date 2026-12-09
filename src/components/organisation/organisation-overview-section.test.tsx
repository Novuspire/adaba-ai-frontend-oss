// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { overviewFixture } from "@/test/fixtures/organisation-overview";
import { ApiError } from "@/lib/api/client";
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
import { OrganisationOverviewSection } from "./organisation-overview-section";
let client: QueryClient;
beforeEach(() => { mocks.request.mockReset(); client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); });
afterEach(() => { cleanup(); client.clear(); });
function mount(data: typeof overviewFixture | null = overviewFixture, error: string | null = null) {
  render(<QueryClientProvider client={client}><OrganisationOverviewSection initialOverview={data} initialError={error} /></QueryClientProvider>);
}
describe("live organization Overview", () => {
  it("uses backend totals, case links and verification without inventing dates or capacity", async () => {
    mocks.request.mockResolvedValue(overviewFixture);
    mount();
    const card = screen.getByRole("heading", { name: "New submissions" }).closest("article")!;
    expect(within(card).getByText("7")).toBeInTheDocument();
    const intake = within(screen.getByRole("region", { name: "Intake activity" }));
    expect(intake.getByText("Survivor accounts").parentElement).toHaveTextContent("24");
    expect(intake.getByText("Accounts with no report").parentElement).toHaveTextContent("8");
    expect(intake.getByText("Draft reports").parentElement).toHaveTextContent("3");
    expect(intake.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign lawyer" })).toHaveAttribute("href", `/organisation/cases/${overviewFixture.awaiting_cases[0].id}`);
    expect(screen.getAllByText("Not reviewed").length).toBeGreaterThan(0);
    expect(screen.getByText("Not recorded")).toBeInTheDocument();
    expect(screen.getByText("Unverified")).toBeInTheDocument();
    expect(screen.getByText("Fictional Lawyer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Assessment needs retry" })).toHaveAttribute("href", `/organisation/cases/${overviewFixture.attention[0].case_id}`);
    expect(screen.queryByText("Sara L.")).not.toBeInTheDocument();
    expect(screen.queryByText("Busy")).not.toBeInTheDocument();
  });
  it("keeps the submitted-case overview available before the backend supplies intake counts", () => {
    const data = { ...overviewFixture, counts: { new_submissions: 7, awaiting_assignment: 6, active: 12, closed: 2 } };
    mocks.request.mockResolvedValue(data);
    mount(data);
    const intake = within(screen.getByRole("region", { name: "Intake activity" }));
    expect(intake.getAllByText("—")).toHaveLength(3);
    expect(screen.getByText("Fictional alias")).toBeInTheDocument();
  });
  it("refreshes the queue and workload after records change", async () => {
    mocks.request.mockResolvedValue(overviewFixture);
    mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh overview" })).toBeEnabled());
    mocks.request.mockResolvedValue({ ...overviewFixture, counts: { ...overviewFixture.counts, awaiting_assignment: 0 }, awaiting_cases: [], lawyer_workload: [] });
    fireEvent.click(screen.getByRole("button", { name: "Refresh overview" }));
    expect(await screen.findByText("No cases awaiting assignment.")).toBeInTheDocument();
    expect(screen.getByText("No lawyer accounts yet.")).toBeInTheDocument();
    expect(screen.queryByText("Fictional Lawyer")).not.toBeInTheDocument();
  });
  it("puts the stored submission date beside the case reference", () => {
    const submittedAt = "2026-10-19T09:30:00Z";
    const first = overviewFixture.awaiting_cases[0];
    const data = { ...overviewFixture, awaiting_cases: [{ ...first, submitted_at: submittedAt }] };
    mocks.request.mockResolvedValue(data);
    mount(data);
    const caseCell = within(screen.getByRole("table")).getByText(first.case_no).closest("td")!;
    expect(caseCell).toHaveTextContent("Submitted 19 Oct 2026");
    expect(within(caseCell).getByText("19 Oct 2026")).toHaveAttribute("datetime", submittedAt);
  });
  it("clears sensitive old content when permission is lost", async () => {
    mocks.request.mockRejectedValue(new ApiError("Organization staff access is required.", 403));
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("Organization staff access is required.");
    expect(screen.queryByText("Fictional alias")).not.toBeInTheDocument();
    const card = screen.getByRole("heading", { name: "New submissions" }).closest("article")!;
    expect(within(card).getByText("—")).toBeInTheDocument();
  });
  it("shows unknown values and retry instructions when data cannot be loaded", async () => {
    mocks.request.mockRejectedValue(new ApiError("The service took too long to respond.", 504));
    mount(null, "The service took too long to respond.");
    expect(await screen.findByRole("alert")).toHaveTextContent("Refresh overview to try again.");
    expect(screen.getByText("Assignment queue unavailable.")).toBeInTheDocument();
    expect(screen.queryByText("No cases awaiting assignment.")).not.toBeInTheDocument();
  });
});
