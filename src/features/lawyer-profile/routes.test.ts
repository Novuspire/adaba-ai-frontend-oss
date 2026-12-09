import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  request: vi.fn(),
  clear: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({
  getCurrentUser: mocks.user,
  authenticatedRequest: mocks.request,
}));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { PUT, GET } from "@/app/api/legal/profile/route";
import { GET as lawyers } from "@/app/api/staff/lawyers/route";
const fields = {
  country: "Fictional Country",
  city: "Test City",
  professional_title: "Lawyer",
  practising_jurisdiction: "TEST",
  registration_body: "Fictional Registry",
  year_of_call: "2020",
  registration_number: "TEST-001",
};
function post(body: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/legal/profile", {
    method: "PUT",
    headers: { origin },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("ADABA_DASHBOARD_OWNER_USER_ID", "developer");
  mocks.user.mockResolvedValue({ id: "lawyer", role: "lawyer" });
});
afterEach(() => vi.unstubAllEnvs());
describe("lawyer profile boundaries", () => {
  it("rejects anonymous and survivor profile access", async () => {
    mocks.user.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    mocks.user.mockResolvedValueOnce({ id: "survivor", role: "survivor" });
    expect((await PUT(post(fields))).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects cross-origin changes and forged verification or identity", async () => {
    expect((await PUT(post(fields, "https://elsewhere.example"))).status).toBe(
      403,
    );
    for (const extra of [
      { status: "verified" },
      { verified_at: "today" },
      { user_id: "someone" },
    ])
      expect((await PUT(post({ ...fields, ...extra }))).status).toBe(422);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("returns backend verification status rather than inferring it in the client", async () => {
    mocks.request.mockResolvedValue({
      ...fields,
      status: "verified",
      verified_at: "2026-10-15",
      missing_fields: [],
    });
    const response = await PUT(post(fields));
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("verified");
    expect(mocks.request).toHaveBeenCalledWith(
      "/lawyer/profile",
      { method: "PUT", body: JSON.stringify(fields) },
      { persistRefresh: true },
    );
  });
  it("limits the professional directory to organization staff", async () => {
    expect((await lawyers()).status).toBe(403);
    mocks.user.mockResolvedValue({ id: "staff", role: "organisation" });
    mocks.request.mockResolvedValue([]);
    const response = await lawyers();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
