import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: vi.fn(), authenticatedRequest: vi.fn(), authenticatedDownload: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: vi.fn() }));
import { getCurrentUser, authenticatedRequest } from "@/lib/auth/dal";
import { boundedBody, feedbackProxy } from "./proxy";
const id = "11000000-0000-4000-8000-000000000001";
beforeEach(() => { vi.clearAllMocks(); vi.mocked(getCurrentUser).mockResolvedValue({ id, email: "test@example.test", first_name: null, last_name: null, role: "survivor", date_added: "", last_updated: "" }); });
describe("feedback proxy", () => {
  it("rejects signed-out callers and cross-origin writes", async () => {
    vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
    expect((await feedbackProxy(new Request("http://localhost/api/feedback"))).status).toBe(401);
    const request = new Request(`http://localhost/api/feedback/${id}`, { method: "PATCH", headers: { origin: "https://other.example" }, body: "{}" });
    expect((await feedbackProxy(request, [id])).status).toBe(403);
    expect(authenticatedRequest).not.toHaveBeenCalled();
  });
  it("limits request streams even without content-length", async () => {
    await expect(boundedBody(new Request("http://localhost", { method: "POST", body: "x".repeat(200) }), 100)).rejects.toMatchObject({ status: 413 });
  });
  it("validates dynamic identifiers and only forwards supported filters", async () => {
    expect((await feedbackProxy(new Request("http://localhost/api/feedback/bad"), ["bad"])).status).toBe(422);
    vi.mocked(authenticatedRequest).mockResolvedValue({ items: [] });
    await feedbackProxy(new Request("http://localhost/api/feedback?scope=inbox&secret=hidden"));
    expect(authenticatedRequest).toHaveBeenCalledWith("/feedback?scope=inbox", expect.anything(), { persistRefresh: true });
  });
});
