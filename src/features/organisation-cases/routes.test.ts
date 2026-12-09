import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { PUT, PATCH, POST } from "@/app/api/organisation/cases/[caseId]/[action]/route";
const caseId = "11111111-1111-4111-8111-111111111111", lawyerId = "22222222-2222-4222-8222-222222222222";
function context(action: string) { return { params: Promise.resolve({ caseId, action }) }; }
function request(body: unknown, method = "PUT", origin = "http://localhost:3000") { return new Request("http://localhost:3000/api/organisation/cases/action", { method, headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) }); }
describe("organization case actions", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ id: "staff", role: "organisation" }); });
  afterEach(() => vi.unstubAllEnvs());
  it("acknowledges an opened report through a same-origin staff mutation only", async () => {
    mocks.request.mockResolvedValue({ status: "under_review" });
    expect((await POST(request({}, "POST"), context("opened"))).status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith(`/review/organisation/cases/${caseId}/opened`, { method: "POST", body: "{}" }, { persistRefresh: true });
    expect((await POST(request({ status: "closed" }, "POST"), context("opened"))).status).toBe(422);
    expect((await POST(request({}, "POST", "https://other.example"), context("opened"))).status).toBe(403);
  });
  it("denies survivor/lawyer and cross-origin changes before backend requests", async () => {
    for (const role of ["survivor", "lawyer"]) { mocks.user.mockResolvedValue({ id: role, role }); expect((await PUT(request({}), context("assignment"))).status).toBe(403); }
    expect((await PUT(request({}, "PUT", "https://other.example"), context("assignment"))).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("passes the expected assignment version and no client-supplied role", async () => {
    mocks.request.mockResolvedValue({});
    const payload = { lawyer_id: lawyerId, expected_lawyer_id: null };
    expect((await PUT(request(payload), context("assignment"))).status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith(`/review/cases/${caseId}/assignment`, expect.objectContaining({ body: JSON.stringify(payload) }), { persistRefresh: true });
    expect((await PUT(request({ ...payload, organization_key: "other" }), context("assignment"))).status).toBe(422);
  });
  it("uses server-owned library settings and rejects unconfigured jurisdictions", async () => {
    mocks.request.mockResolvedValueOnce({ lawyers: [], jurisdictions: ["TEST"], library_id: "private", library_version: "v1", fictional_pilot: true }).mockResolvedValue({});
    expect((await PUT(request({ jurisdiction: "TEST", output_language: "en", report_language: "und" }), context("context"))).status).toBe(200);
    expect(mocks.request).toHaveBeenLastCalledWith(`/review/cases/${caseId}/assessment-context`, expect.objectContaining({ body: JSON.stringify({ library_id: "private", library_version: "v1", jurisdictions: ["TEST"], jurisdiction_status: "confirmed", report_language: "und", output_language: "en" }) }), { persistRefresh: true });
  });
  it("rejects invalid intake fields and unknown actions", async () => {
    expect((await PATCH(request({ priority: "Emergency", expected_updated_at: "bad" }, "PATCH"), context("intake"))).status).toBe(422);
    expect((await PUT(request({}), context("delete"))).status).toBe(404);
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
