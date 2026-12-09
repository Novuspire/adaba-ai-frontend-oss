// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { legalOverviewFixture as fixture } from "@/test/fixtures/legal-overview";
import { ApiError } from "@/lib/api/client";
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
import { LawyerOverviewSection } from "./lawyer-overview-section";
let client: QueryClient;
beforeEach(() => { mocks.request.mockReset(); client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); });
afterEach(() => { cleanup(); client.clear(); });
function mount(data: typeof fixture | null = fixture) {
  render(<QueryClientProvider client={client}><LawyerOverviewSection firstName="Fictional" initialOverview={data} initialError={data ? null : "Case data could not be loaded."} /></QueryClientProvider>);
}
describe("live lawyer Overview", () => {
  it("shows full totals, reviewed classifications, real activity links and independent focus counts", () => {
    mocks.request.mockResolvedValue(fixture); mount();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("11")).toBeInTheDocument();
    expect(screen.getByText("Reviewed: Fictional reviewed issue")).toBeInTheDocument();
    expect(screen.getByText("AI draft: The survivor reported unwanted contact.")).toBeInTheDocument();
    expect(screen.queryByText(fixture.attention[0].summary!)).not.toBeInTheDocument();
    expect(screen.getByText("New survivor message")).toBeInTheDocument();
    expect(screen.getByText("Not recorded")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review now" })).toHaveAttribute("href", `/legal/cases/${fixture.attention[0].id}`);
    expect(screen.getByRole("link", { name: fixture.activities[0].description })).toHaveAttribute("href", `/legal/cases/${fixture.attention[0].id}`);
    expect(within(screen.getByText("Review case assessments").closest("li")!).getByText("5")).toBeInTheDocument();
  });
  it("refreshes after assignments change and renders true empty states", async () => {
    mocks.request.mockResolvedValue(fixture); mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh overview" })).toBeEnabled());
    mocks.request.mockResolvedValue({ ...fixture, active: 0, attention_total: 0, attention: [], activities: [] });
    fireEvent.click(screen.getByRole("button", { name: "Refresh overview" }));
    expect(await screen.findByText("You’re all caught up")).toBeInTheDocument();
    expect(screen.queryByText("Reviewed: Fictional reviewed issue")).not.toBeInTheDocument();
    expect(screen.getByText("New case activity will appear here.")).toBeInTheDocument();
  });
  it("accepts human-review cases with no generated summary or summary origin", async () => {
    const row = { ...fixture.attention[0], summary: null, summary_origin: null, case_snapshot: null, summary_status: "human_review_only" };
    mocks.request.mockResolvedValue({ ...fixture, attention: [row] });
    mount();
    expect(await screen.findByText("Human review only.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("keeps the last overview and hides validation details when refresh data is malformed", async () => {
    mocks.request.mockResolvedValueOnce(fixture).mockResolvedValue({ ...fixture, attention: [{ ...fixture.attention[0], summary: 123 }] });
    mount();
    const refresh = screen.getByRole("button", { name: "Refresh overview" });
    await waitFor(() => expect(refresh).toBeEnabled());
    fireEvent.click(refresh);
    const message = await screen.findByRole("alert");
    expect(message).toHaveTextContent("We couldn’t refresh your overview. Showing the last successful update.");
    expect(message).not.toHaveTextContent(/invalid_type|summary|expected/);
    expect(screen.getByText("Reviewed: Fictional reviewed issue")).toBeInTheDocument();
  });
  it("removes protected content on permission loss", async () => {
    mocks.request.mockRejectedValue(new ApiError("Lawyer access is required.", 403)); mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("Lawyer access is required.");
    expect(screen.queryByText("Reviewed: Fictional reviewed issue")).not.toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(4);
  });
  it("distinguishes unavailable data from zero cases", async () => {
    mocks.request.mockRejectedValue(new ApiError("Service unavailable", 503)); mount(null);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText("You’re all caught up")).not.toBeInTheDocument();
    expect(screen.getByText("Casework details unavailable.")).toBeInTheDocument();
  });
});
