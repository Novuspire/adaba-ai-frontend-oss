import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { POST, GET, DELETE } from "./route";
import { POST as complete } from "./[id]/complete/route";
const id = "20000000-0000-4000-8000-000000000001";
function upload(overrides = {}, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/organisation/sandbox/documents", { method: "POST",
    headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ request_id: id, filename: "law.pdf", size_bytes: 50 * 1024 * 1024, sha256: "a".repeat(64), ...overrides }) });
}
beforeEach(() => { vi.clearAllMocks(); mocks.user.mockResolvedValue({ id: "staff", role: "organisation" }); mocks.request.mockResolvedValue({ id }); });
afterEach(() => vi.unstubAllEnvs());
it("authorizes organization access and same origin before reserving storage", async () => {
  mocks.user.mockResolvedValueOnce(null); expect((await POST(upload())).status).toBe(401);
  mocks.user.mockResolvedValueOnce({ id: "survivor", role: "survivor" }); expect((await POST(upload())).status).toBe(403);
  expect((await POST(upload({}, "https://other.invalid"))).status).toBe(403);
  expect(mocks.request).not.toHaveBeenCalled();
});
it("allows 50 MB metadata and refuses larger files and client-selected libraries", async () => {
  expect((await POST(upload())).status).toBe(201);
  expect(mocks.request).toHaveBeenCalledWith("/library/uploads", expect.objectContaining({ method: "POST" }), { persistRefresh: true });
  mocks.request.mockClear();
  expect((await POST(upload({ size_bytes: 50 * 1024 * 1024 + 1 }))).status).toBe(422);
  expect((await POST(upload({ library: "shared" }))).status).toBe(422);
  expect(mocks.request).not.toHaveBeenCalled();
});
it("proxies durable progress and idempotent completion with no caching", async () => {
  const response = await GET(new Request("http://localhost:3000/api/organisation/sandbox/documents"));
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(mocks.request).toHaveBeenLastCalledWith("/library/uploads", { method: "GET" }, { persistRefresh: true });
  expect((await complete(new Request(`http://localhost:3000/api/organisation/sandbox/documents/${id}/complete`, { method: "POST", headers: { origin: "http://localhost:3000" } }), { params: Promise.resolve({ id }) })).status).toBe(202);
  expect(mocks.request).toHaveBeenLastCalledWith(`/library/uploads/${id}/complete`, { method: "POST" }, { persistRefresh: true });
});
it("keeps provider deletion explicitly unavailable", async () => {
  expect((await DELETE(upload())).status).toBe(405);
});
