import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn(), download: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request, authenticatedDownload: mocks.download }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { GET as documents } from "@/app/api/review/cases/[caseId]/documents/route";
import { POST as review } from "@/app/api/review/cases/[caseId]/document-reviews/route";
import { GET as download } from "@/app/api/review/cases/[caseId]/documents/[documentType]/download/route";

const caseId = "11111111-1111-4111-8111-111111111111", assessmentId = "22222222-2222-4222-8222-222222222222";
const context = () => ({ params: Promise.resolve({ caseId }) });
function post(body: unknown = {}) { return new Request(`http://localhost:3000/api/review/cases/${caseId}/document-reviews`, { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify(body) }); }
describe("case document proxy boundaries", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ id: "staff", role: "organisation" }); vi.stubEnv("ADABA_DASHBOARD_OWNER_USER_ID", "developer"); });
  afterEach(() => vi.unstubAllEnvs());
  it("rejects anonymous and survivor sessions before reaching the backend", async () => {
    mocks.user.mockResolvedValueOnce(null);
    expect((await documents(new Request("http://localhost:3000"), context())).status).toBe(401);
    mocks.user.mockResolvedValueOnce({ id: "survivor", role: "survivor" });
    expect((await documents(new Request("http://localhost:3000"), context())).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects cross-origin reviews and forged reviewer fields", async () => {
    expect((await review(new Request("http://localhost:3000", { method: "POST", headers: { origin: "https://other.example" } }), context())).status).toBe(403);
    expect((await review(post({ assessment_id: assessmentId, document_type: "affidavit", expected_review_id: null, decision: "reviewed", notes: "", reviewer_id: "forged" }), context())).status).toBe(422);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("forwards exact assessment/review versions without exposing backend credentials", async () => {
    mocks.download.mockResolvedValue({ bytes: new Uint8Array([0x50, 0x4b, 255]).buffer, contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    const response = await download(new Request(`http://localhost:3000/download?assessment_id=${assessmentId}&format=docx`), { params: Promise.resolve({ caseId, documentType: "affidavit" }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([0x50, 0x4b, 255]));
    expect(mocks.download).toHaveBeenCalledWith(`/review/cases/${caseId}/documents/affidavit/download?format=docx&assessment_id=${assessmentId}`);
  });
  it("does not serve a download with an unexpected media type", async () => {
    mocks.download.mockResolvedValue({ bytes: new ArrayBuffer(0), contentType: "text/html" });
    const response = await download(new Request(`http://localhost:3000/download?assessment_id=${assessmentId}&format=pdf`), { params: Promise.resolve({ caseId, documentType: "affidavit" }) });
    expect(response.status).toBe(502);
  });
});

it("validates structured classification corrections and requires a review reason", async () => {
  const { reviewInputSchema } = await import("./schemas");
  const payload = { assessment_id: "11111111-1111-4111-8111-111111111111", document_type: "case_summary", expected_review_id: null, decision: "reviewed", notes: "Corrected after reviewing the report.", reviewed_violations: [{ category: "Reviewed category", reasoning: "Reported facts require review.", uncertainties: [], source_ids: [] }] };
  expect(reviewInputSchema.safeParse(payload).success).toBe(true);
  expect(reviewInputSchema.safeParse({ ...payload, notes: "" }).success).toBe(false);
  expect(reviewInputSchema.safeParse({ ...payload, document_type: "affidavit" }).success).toBe(false);
  expect(reviewInputSchema.safeParse({ ...payload, reviewed_violations: [] }).success).toBe(true);
});
