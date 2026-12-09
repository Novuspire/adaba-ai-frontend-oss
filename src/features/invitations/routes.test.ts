import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  request: vi.fn(),
  publicRequest: vi.fn(),
  clear: vi.fn(),
  rotate: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({
  getCurrentUser: mocks.user,
  authenticatedRequest: mocks.request,
}));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear, rotateSessionRevision: mocks.rotate }));
vi.mock("@/lib/api/client", async (original) => ({
  ...(await original<typeof import("@/lib/api/client")>()),
  apiRequest: mocks.publicRequest,
}));
import { GET, POST } from "@/app/api/staff/invitations/route";
import { POST as change } from "@/app/api/staff/invitations/[inviteId]/[action]/route";
import { POST as recipient } from "@/app/api/invitations/[action]/route";
const token = "x".repeat(43);
function post(body: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/invitations", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
const context = (action: string) => ({ params: Promise.resolve({ action }) });
describe("staff invitations proxy", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("ADABA_DASHBOARD_OWNER_USER_ID", "developer");
    mocks.user.mockResolvedValue({ id: "staff", role: "organisation" });
  });
  afterEach(() => vi.unstubAllEnvs());
  it("denies anonymous, survivor and lawyer management", async () => {
    for (const user of [
      null,
      { id: "u", role: "survivor" },
      { id: "u", role: "lawyer" },
    ]) {
      mocks.user.mockResolvedValue(user);
      expect((await GET()).status).toBe(user ? 403 : 401);
    }
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects cross-origin posts and role or organization forgery", async () => {
    expect(
      (
        await POST(
          post(
            { email: "a@example.com", role: "lawyer" },
            "https://attacker.example",
          ),
        )
      ).status,
    ).toBe(403);
    expect(
      (await POST(post({ email: "a@example.com", role: "admin" }))).status,
    ).toBe(422);
    expect(
      (
        await POST(
          post({
            email: "a@example.com",
            role: "lawyer",
            organization_key: "other",
          }),
        )
      ).status,
    ).toBe(422);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("allows only known invitation actions and valid IDs", async () => {
    expect(
      (
        await change(post({}), {
          params: Promise.resolve({ inviteId: "bad", action: "revoke" }),
        })
      ).status,
    ).toBe(422);
    expect(
      (await recipient(post({ token }), context("grant-admin"))).status,
    ).toBe(422);
  });
  it("keeps preview anonymous and uncached; rejects injected acceptance claims", async () => {
    mocks.publicRequest.mockResolvedValue({
      role: "lawyer",
      email_hint: "a***@example.com",
      existing_account: false,
      expires_at: "2026-10-20",
    });
    const response = await recipient(post({ token }), context("preview"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.request).not.toHaveBeenCalled();
    expect(
      (
        await recipient(
          post({ token, role: "organisation" }),
          context("accept"),
        )
      ).status,
    ).toBe(422);
  });
  it("uses the signed-in identity for existing-account acceptance", async () => {
    mocks.request.mockResolvedValue({
      message: "Invitation accepted.",
      role: "lawyer",
      user_created: false,
    });
    expect((await recipient(post({ token }), context("accept"))).status).toBe(
      200,
    );
    expect(mocks.request).toHaveBeenCalledWith(
      "/auth/invitations/accept",
      { method: "POST", body: JSON.stringify({ token }) },
      { persistRefresh: true },
    );
    expect(mocks.publicRequest).not.toHaveBeenCalled();
    expect(mocks.rotate).toHaveBeenCalledOnce();
  });
  it("handles malformed JSON without a server error", async () => {
    const request = new Request("http://localhost:3000/api/invitations", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
      body: "{",
    });
    expect((await recipient(request, context("accept"))).status).toBe(400);
  });
});
