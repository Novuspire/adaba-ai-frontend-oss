import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { legalOverviewFixture } from "@/test/fixtures/legal-overview";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: vi.fn() }));
import { GET } from "@/app/api/legal/dashboard/route";
beforeEach(() => { vi.resetAllMocks(); vi.stubEnv("ADABA_DASHBOARD_OWNER_USER_ID", "developer"); });
afterEach(() => vi.unstubAllEnvs());
describe("lawyer overview proxy", () => {
  it("requires an lawyer identity before contacting the backend", async () => {
    for (const user of [null, { id: "s", role: "survivor" }, { id: "o", role: "organisation" }]) {
      mocks.user.mockResolvedValue(user);
      expect((await GET()).status).toBe(user ? 403 : 401);
    }
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("returns validated uncached data from the trusted overview endpoint", async () => {
    mocks.user.mockResolvedValue({ id: "staff", role: "lawyer" });
    mocks.request.mockResolvedValue(legalOverviewFixture);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual(legalOverviewFixture);
    expect(mocks.request).toHaveBeenCalledWith("/review/legal/dashboard", {}, { persistRefresh: true });
  });
  it("retains the configured developer exception without trusting an email", async () => {
    mocks.user.mockResolvedValue({ id: "developer", role: "survivor" });
    mocks.request.mockResolvedValue(legalOverviewFixture);
    expect((await GET()).status).toBe(200);
  });
});
