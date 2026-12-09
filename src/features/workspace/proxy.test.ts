import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), request: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { workspaceProxy } from "./proxy";
const req = (path: string, method = "GET", body?: unknown, origin = "http://localhost") => new Request(`http://localhost/api/workspace/${path}`, { method, headers: { origin }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ id: "user" }); mocks.request.mockResolvedValue({}); });
describe("workspace proxy", () => {
  it("requires authentication, write origin and whitelisted paths", async () => {
    mocks.user.mockResolvedValueOnce(null);
    expect((await workspaceProxy(req("preferences"),["preferences"])).status).toBe(401);
    expect((await workspaceProxy(req("preferences","PATCH",{},"https://evil.example"),["preferences"])).status).toBe(403);
    expect((await workspaceProxy(req("admin"),["admin"])).status).toBe(404);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("validates the dashboard, query and pagination before forwarding", async () => {
    expect((await workspaceProxy(req("search?dashboard=superuser&q=test"),["search"])).status).toBe(422);
    expect((await workspaceProxy(req("search?dashboard=lawyer&q=a"),["search"])).status).toBe(422);
    const result = await workspaceProxy(req("search?dashboard=lawyer&q=case&offset=25&limit=25&role=admin"),["search"]);
    expect(result.status).toBe(200); expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.request).toHaveBeenCalledWith("/workspace/search?dashboard=lawyer&q=case&offset=25&limit=25", { method: "GET" }, { persistRefresh: true });
  });
  it("forbids arbitrary preference keys and bounds streamed writes", async () => {
    expect((await workspaceProxy(req("preferences","PATCH",{ cases: true, messages: true, feedback: true, role: "organisation" }),["preferences"])).status).toBe(422);
    const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode("x".repeat(17000))); c.close(); } });
    const request = new Request("http://localhost/api/workspace/preferences",{ method:"PATCH",headers:{origin:"http://localhost"},body:stream,duplex:"half" } as RequestInit);
    expect((await workspaceProxy(request,["preferences"])).status).toBe(413);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("handles malformed JSON and validates notification IDs", async () => {
    const request = new Request("http://localhost/api/workspace/preferences", { method:"PATCH",headers:{origin:"http://localhost"},body:"{" });
    expect((await workspaceProxy(request,["preferences"])).status).toBe(400);
    expect((await workspaceProxy(req("notifications/read?dashboard=survivor","POST",{ids:["other-user-id"]}),["notifications","read"])).status).toBe(422);
    expect((await workspaceProxy(req("notifications/read?dashboard=survivor","POST",{all:true}),["notifications","read"])).status).toBe(200);
  });
});
