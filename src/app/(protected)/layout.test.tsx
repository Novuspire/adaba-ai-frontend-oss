import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
const mocks = vi.hoisted(() => ({ requireCurrentUser: vi.fn() }));
vi.mock("@/lib/auth/dal", () => mocks);
vi.mock("@/lib/auth/session", () => ({ getSessionRevision: async () => "current-session" }));
vi.mock("@/components/auth/auth-service-unavailable", () => ({ AuthServiceUnavailable: () => null }));
vi.mock("@/components/providers/react-query-provider", () => ({ ReactQueryProvider: () => null }));
import ProtectedLayout from "./layout";
import { AuthServiceUnavailable } from "@/components/auth/auth-service-unavailable";
import { ReactQueryProvider } from "@/components/providers/react-query-provider";
import { SessionBoundary } from "@/components/auth/session-boundary";

describe("protected layout authentication recovery", () => {
  beforeEach(() => { mocks.requireCurrentUser.mockReset(); });
  it.each([503, 504, 429])("renders recovery without protected children for status %s", async (status) => {
    mocks.requireCurrentUser.mockRejectedValue(new ApiError("backend detail", status));
    const result = await ProtectedLayout({ children: "protected content" });
    expect(result.type).toBe(AuthServiceUnavailable);
    expect(result.props).not.toHaveProperty("children");
  });
  it("renders the authenticated app after recovery", async () => {
    mocks.requireCurrentUser.mockResolvedValue({ id: "pilot" });
    const result = await ProtectedLayout({ children: "protected content" });
    expect(result.type).toBe(SessionBoundary);
    expect(result.props.revision).toBe("current-session");
    expect(result.props.children.type).toBe(ReactQueryProvider);
    expect(result.props.children.props).toMatchObject({ scope: "pilot", children: "protected content" });
  });
  it("preserves sign-in redirects and unexpected errors", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    mocks.requireCurrentUser.mockRejectedValue(redirect);
    await expect(ProtectedLayout({ children: "private" })).rejects.toBe(redirect);
  });
});
