// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import framework from "@/features/framework-assessment/fixture.test.json";
import { emptyIntake } from "@/features/intake/schema";
import { readLegalCasesInput } from "@/features/legal-workspace/navigation";
import { legalDetailSchema } from "@/features/legal-workspace/schemas";
import { legalCitationFixture, legalOverviewFixture } from "@/test/fixtures/legal-overview";
import { LawyerCaseDetails } from "./lawyer-case-details";
import { KnowledgeCaseSources } from "./lawyer-knowledge-hub";

const mocks = vi.hoisted(() => ({ tab: "overview", request: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
  usePathname: () => "/legal/cases",
  useSearchParams: () => new URLSearchParams({ tab: mocks.tab }),
}));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
vi.mock("@/components/messaging/unread-message-count", () => ({ UnreadMessageCount: () => null }));

const row = legalOverviewFixture.attention[0];
const detail = legalDetailSchema.parse({
  id: row.id, viewer_id: row.assigned_lawyer_id, case: { ...row, assignment_reviewed: false, triage_reviewed: false, draft_ready: false },
  case_hash_key: "", assignment_revision: null, assignment_reviewed: false, assessment: { status: "not_requested", assessment: null },
  reviews: {}, evidence_reviewed: false, affidavit_finalised: false, closed: false,
  testimonies: [], evidence: [], messages: [], unread_conversations: 0,
});

beforeEach(() => {
  mocks.tab = "overview";
  mocks.request.mockImplementation(async (path: string) => {
    if (path.endsWith("/survivor-intake")) return { intake: { ...emptyIntake(), immediate_concern: "yes", safe_to_contact: "no" }, version: 1, can_edit: false, safety_review_requested: true };
    if (path.endsWith("/framework-assessment")) return framework.initial;
    if (path.endsWith("/progress")) return { status: "lawyer_assigned", action_needed: false, updated_at: row.updated_at, actions: ["request_information", "close"] };
    if (path.endsWith("/legal-name")) return { legal_name: null, lawyer_name: null, confirmation_token: null, shared: false };
    throw new Error("No test response configured.");
  });
});
afterEach(() => { cleanup(); mocks.request.mockReset(); });

function mount(caseDetail = detail) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = () => <QueryClientProvider client={client}>
    <LawyerCaseDetails detail={caseDetail} listInput={readLegalCasesInput({ sort: "reported" })} />
  </QueryClientProvider>;
  const mountResult = render(view());
  return function open(tab: string) {
    mocks.tab = tab;
    mountResult.rerender(view());
  };
}

it("accounts for all eight Overview sections after the move and keeps the safety controls", async () => {
  const open = mount();
  const overview = within(screen.getByRole("tabpanel", { name: "Overview" }));
  expect(overview.getAllByRole("heading", { level: 2 }).map(heading => heading.textContent)).toEqual([
    "Case snapshot", "Assignment review", "Case assessment", "Pending actions", "Case progress",
  ]);
  const warning = within(await overview.findByRole("region", { name: "Safety notice" }));
  expect(warning.getByRole("status")).toHaveTextContent("Urgent safety concern reported. Use in-app messages only.");
  expect(warning.getByRole("link", { name: "Safety & privacy" })).toHaveAttribute("href", `/legal/cases/${row.id}?sort=reported&tab=safety`);

  open("safety");
  const safety = within(screen.getByRole("tabpanel", { name: "Safety & privacy" }));
  expect(safety.getAllByRole("heading", { level: 2 }).map(heading => heading.textContent?.trim())).toEqual([
    "Safety and contact", "Name for legal documents", "Evidence and risk assessment",
  ]);
  expect(safety.getByText(/Do not contact outside the app/)).toBeVisible();
  await userEvent.click(safety.getByText("More case details"));
  expect(safety.getByText("Additional support requested")).toBeVisible();
  await userEvent.click(safety.getByRole("button", { name: "View name-sharing status" }));
  expect(await safety.findByRole("button", { name: "Ask in Messages" })).toBeVisible();
  await userEvent.click(await safety.findByRole("button", { name: "Review assessment" }));
  expect(safety.getByRole("button", { name: "Save assessment" })).toBeVisible();
});

it("links from Evidence and Documents to the relevant safety controls", () => {
  const open = mount();
  const base = `/legal/cases/${row.id}?sort=reported&tab=safety`;
  open("evidence");
  expect(screen.getByRole("link", { name: "Evidence and risk assessment" })).toHaveAttribute("href", `${base}#safety-assessment`);
  open("documents");
  expect(screen.getByRole("link", { name: "Check legal-name sharing" })).toHaveAttribute("href", `${base}#legal-name-sharing`);
});

it("links the legal resources button and exact cited source to the assigned case in Knowledge Hub", () => {
  mount({ ...detail, assessment: { status: "complete", assessment: legalCitationFixture } });
  const hub = `/legal/knowledge?sort=reported&case=${row.id}`;
  expect(screen.getByRole("link", { name: "Explore legal resources" })).toHaveAttribute("href", hub);
  expect(screen.getByRole("link", { name: "Fictional Cedar Rule" })).toHaveAttribute("href", `${hub}#passage-${legalCitationFixture.id}-2`);
  expect(screen.queryByRole("link", { name: "Fictional Elm Rule" })).toBeNull();
});

it("shows reported conduct even when the assessment has no source-backed classification", () => {
  const result = {
    ...legalCitationFixture.result, possible_violations: [],
    reported_conduct: [{ label: "Possible blackmail", text: "The survivor reported a demand for money backed by a threat to share private pictures." }],
  };
  mount({ ...detail, assessment: { status: "complete", assessment: { ...legalCitationFixture, result } } });
  expect(within(screen.getByRole("region", { name: "Reported conduct" })).getByText("Possible blackmail")).toBeInTheDocument();
  expect(screen.getByText("No source-backed classification suggested.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Fictional Cedar Rule" })).not.toBeInTheDocument();
});

it("opens the draft and points to the single assignment review before saving", async () => {
  mount({ ...detail, assessment: { status: "complete", assessment: legalCitationFixture } });
  expect(screen.queryByRole("link", { name: "Review case assignment" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Mark case reviewed" })).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "Review AI draft" }));
  const draft = within(screen.getByRole("region", { name: "Draft review" }));
  expect(draft.getByRole("link", { name: "Review the assignment before saving" })).toHaveAttribute("href", "#case-assignment-review");
  expect(draft.queryByRole("button", { name: "Confirm classifications" })).not.toBeInTheDocument();
});

it("records review of an empty classification draft without confirming any violations", async () => {
  const assessment = { ...legalCitationFixture, result: { ...legalCitationFixture.result, possible_violations: [] } };
  mocks.request.mockImplementation(async () => ({}));
  mount({ ...detail, assignment_reviewed: true, assessment: { status: "complete", assessment } });
  await userEvent.click(screen.getByRole("link", { name: "Review case assessment" }));
  const draft = within(screen.getByRole("region", { name: "Draft review" }));
  expect(draft.getByRole("button", { name: "Add classifications" })).toBeEnabled();
  expect(draft.queryByRole("button", { name: "Confirm classifications" })).not.toBeInTheDocument();
  await userEvent.click(draft.getByRole("button", { name: "Mark assessment reviewed" }));
  const [, options] = mocks.request.mock.calls.find(([path]) => path.endsWith("/document-reviews"))!;
  expect(JSON.parse(options.body)).toEqual({
    assessment_id: assessment.id, document_type: "case_summary", expected_review_id: null,
    decision: "reviewed", notes: "Assessment reviewed. The draft had no suggested classifications.",
  });
});

it("lets an assigned lawyer open uncited passages in the Knowledge Hub", async () => {
  const assessment = { ...legalCitationFixture, result: { ...legalCitationFixture.result, possible_violations: [] } };
  render(<KnowledgeCaseSources detail={{ ...detail, assessment: { status: "complete", assessment } }} listInput={readLegalCasesInput({})} />);
  expect(screen.getByText("No legal sources have been cited for this case yet.")).toBeVisible();
  const research = within(screen.getByRole("region", { name: "Retrieved for research" }));
  await userEvent.click(research.getByText("Fictional Elm Rule"));
  expect(research.getByText("Retrieved but not cited in the draft.")).toBeVisible();
});
