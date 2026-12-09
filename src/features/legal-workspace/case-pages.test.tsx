import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ApiError } from "@/lib/api/client";
import { legalCitationFixture, legalOverviewFixture } from "@/test/fixtures/legal-overview";
import LawyerCasesPage from "@/app/(protected)/legal/cases/page";
import LawyerCasePage from "@/app/(protected)/legal/cases/[caseId]/page";
import LawyerKnowledgePage from "@/app/(protected)/legal/knowledge/page";
import { loadLegalCases } from "./server";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  access: vi.fn(),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
  redirect: vi.fn(() => { throw new Error("REDIRECT"); }),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound, redirect: mocks.redirect }));
vi.mock("@/lib/auth/dal", () => ({ authenticatedRequest: mocks.request, requireDashboardAccess: mocks.access }));
vi.mock("@/components/legal/lawyer-cases-section", () => ({ LawyerCasesSection: () => null }));
vi.mock("@/components/legal/lawyer-case-details", () => ({ LawyerCaseDetails: () => null }));

const row = { ...legalOverviewFixture.attention[0], assignment_reviewed: false, triage_reviewed: false, draft_ready: false };
const caseId = row.id;
const detail = { id: caseId, viewer_id: row.assigned_lawyer_id, case: row, case_hash_key: "", assignment_revision: null,
  assignment_reviewed: false, assessment: { status: "not_requested", assessment: null }, reviews: {}, evidence_reviewed: false,
  affidavit_finalised: false, closed: false, testimonies: [], evidence: [], messages: [], unread_conversations: 0 };

beforeEach(() => vi.resetAllMocks());

describe("lawyer case navigation", () => {
  it("loads the list without opening anyone's case or conversation", async () => {
    mocks.request.mockResolvedValue({ items: [row], counts: { all: 1 }, total: 1, active_count: 1, limit: 25, offset: 0 });
    const result = await loadLegalCases({});
    expect(mocks.access).toHaveBeenCalledWith("lawyer");
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.request).toHaveBeenCalledWith(expect.stringMatching(/^\/review\/legal\/cases\?/));
    expect(result.page?.items[0].id).toBe(caseId);
  });

  it("redirects legacy case links with their requested tab and list filters", async () => {
    mocks.redirect.mockImplementation(() => { throw new Error("REDIRECT"); });
    await expect(LawyerCasesPage({ searchParams: Promise.resolve({ case: caseId, tab: "messages", sort: "reported", offset: "25" }) }))
      .rejects.toThrow("REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith(`/legal/cases/${caseId}?sort=reported&offset=25&tab=messages`);
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("loads only the requested detail and preserves the return filters", async () => {
    mocks.request.mockResolvedValue(detail);
    const page = await LawyerCasePage({ params: Promise.resolve({ caseId }), searchParams: Promise.resolve({ filter: "needs-review", tab: "evidence" }) });
    expect(mocks.access).toHaveBeenCalledWith("lawyer");
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith(`/review/legal/cases/${caseId}`, { cache: "no-store" });
    expect(page.props.listInput.filter).toBe("needs-review");
  });

  it("shows no detail for a case the backend denies", async () => {
    mocks.notFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
    mocks.request.mockRejectedValue(new ApiError("Case was not found.", 404));
    await expect(LawyerCasePage({ params: Promise.resolve({ caseId }), searchParams: Promise.resolve({ tab: "messages" }) }))
      .rejects.toThrow("NOT_FOUND");
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
});

describe("lawyer Knowledge Hub", () => {
  it("lists assigned cases before loading their references", async () => {
    mocks.request.mockResolvedValue({ items: [row], counts: { all: 1 }, total: 26, active_count: 1, limit: 25, offset: 25 });
    const page = await LawyerKnowledgePage({ searchParams: Promise.resolve({ offset: "25" }) });
    const html = renderToStaticMarkup(page);
    expect(mocks.access).toHaveBeenCalledWith("lawyer");
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^\/review\/legal\/cases\?.*offset=25/));
    expect(html).toContain(`/legal/knowledge?case=${caseId}`);
    expect(html).toContain("Previous page");
  });

  it("shows the stored cited passage and edition separately from research leads", async () => {
    mocks.request.mockResolvedValue({ ...detail, assessment: { status: "complete", assessment: legalCitationFixture } });
    const page = await LawyerKnowledgePage({ searchParams: Promise.resolve({ case: caseId }) });
    const html = renderToStaticMarkup(page);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith(`/review/legal/cases/${caseId}`, { cache: "no-store" });
    expect(html).toContain(`id="passage-${legalCitationFixture.id}-2"`);
    expect(html).toContain("Fictional section 7. Repeated unwanted messages may be considered.");
    expect(html).toContain("Fictional unwanted contact");
    expect(html).toContain("2025 edition");
    const [citations, research] = html.split('aria-labelledby="research-passages-heading"');
    expect(citations).not.toMatch(/2024 edition|Uncited older passage|Retrieved but not cited|Additional uncited context/);
    expect(research).toContain("Uncited older passage");
    expect(html).not.toContain("cfa://");
  });

  it("reflects a saved classification review when it changes the source", async () => {
    mocks.request.mockResolvedValue({
      ...detail, assessment: { status: "complete", assessment: legalCitationFixture },
      reviews: { case_summary: { id: "55555555-5555-4555-8555-555555555555", decision: "reviewed", by_current_user: true, reviewed_violations: [{
        category: "Reviewed issue", reasoning: "Review of the evidence", uncertainties: [],
        source_ids: [legalCitationFixture.result.retrieved_sources[2].source_id],
      }] } },
    });
    const html = renderToStaticMarkup(await LawyerKnowledgePage({ searchParams: Promise.resolve({ case: caseId }) }));
    expect(html).toContain("Sources selected in the classification review.");
    expect(html).toContain("Fictional Elm Rule");
    expect(html).toContain("Reviewed issue");
    const [citations, research] = html.split('aria-labelledby="research-passages-heading"');
    expect(citations).not.toContain("Fictional Cedar Rule");
    expect(research).toContain("Fictional Cedar Rule");
  });

  it("returns no citations for a case the backend denies", async () => {
    mocks.notFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
    mocks.request.mockRejectedValue(new ApiError("Case was not found.", 404));
    await expect(LawyerKnowledgePage({ searchParams: Promise.resolve({ case: caseId }) })).rejects.toThrow("NOT_FOUND");
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith(`/review/legal/cases/${caseId}`, { cache: "no-store" });
  });
});
