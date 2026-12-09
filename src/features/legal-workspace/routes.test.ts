import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { POST } from "@/app/api/legal/cases/[caseId]/assignment-review/route";
const caseId = "11111111-1111-4111-8111-111111111111";
const context = () => ({ params: Promise.resolve({ caseId }) });
const request = (body: unknown, origin = "http://localhost:3000") => new Request("http://localhost:3000/api/legal/cases/review", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
describe("lawyer assignment review", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ id: "lawyer", role: "lawyer" }); });
  it("rejects unauthenticated, survivor and cross-origin requests", async () => {
    mocks.user.mockResolvedValue(null);
    expect((await POST(request({}), context())).status).toBe(401);
    mocks.user.mockResolvedValue({ id: "survivor", role: "survivor" });
    expect((await POST(request({}), context())).status).toBe(403);
    expect((await POST(request({}, "https://other.example"), context())).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("forwards versions but rejects caller-supplied identities", async () => {
    const payload = { case_hash_key: "hash", assignment_revision: null };
    mocks.request.mockResolvedValue({ reviewed: true });
    expect((await POST(request(payload), context())).status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith(`/review/legal/cases/${caseId}/assignment-review`, expect.objectContaining({ body: JSON.stringify(payload) }), { persistRefresh: true });
    expect((await POST(request({ ...payload, reviewer_id: "someone-else" }), context())).status).toBe(422);
  });
});
