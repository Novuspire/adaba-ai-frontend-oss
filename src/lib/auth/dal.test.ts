import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({
  authenticatedApiRequest: vi.fn(),
  refreshAccessToken: vi.fn(),
  getSessionTokens: vi.fn(),
  setRefreshedAccessToken: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/service", () => ({
  authenticatedApiRequest: mocks.authenticatedApiRequest,
  refreshAccessToken: mocks.refreshAccessToken,
}));
vi.mock("@/lib/auth/session", () => ({
  getSessionTokens: mocks.getSessionTokens,
  setRefreshedAccessToken: mocks.setRefreshedAccessToken,
}));

import { authenticatedRequest } from "@/lib/auth/dal";

describe("authenticatedRequest", () => {
  beforeEach(() => {
    mocks.authenticatedApiRequest.mockReset();
    mocks.refreshAccessToken.mockReset();
    mocks.getSessionTokens.mockReset();
    mocks.setRefreshedAccessToken.mockReset();
  });

  it("refreshes once, persists the token, and retries a 401", async () => {
    mocks.getSessionTokens.mockResolvedValue({
      accessToken: "expired-access",
      refreshToken: "valid-refresh",
    });
    mocks.authenticatedApiRequest
      .mockRejectedValueOnce(new ApiError("Expired", 401))
      .mockResolvedValueOnce({ id: "user-1" });
    mocks.refreshAccessToken.mockResolvedValue({
      access_token: "fresh-access",
      token_type: "bearer",
    });

    await expect(authenticatedRequest(
      "/users/me",
      {},
      { persistRefresh: true },
    )).resolves.toEqual({ id: "user-1" });
    expect(mocks.refreshAccessToken).toHaveBeenCalledOnce();
    expect(mocks.setRefreshedAccessToken).toHaveBeenCalledWith("fresh-access");
    expect(mocks.authenticatedApiRequest).toHaveBeenLastCalledWith(
      "/users/me",
      "fresh-access",
      {},
    );
  });

  it("does not refresh a forbidden request", async () => {
    mocks.getSessionTokens.mockResolvedValue({
      accessToken: "access",
      refreshToken: "refresh",
    });
    mocks.authenticatedApiRequest.mockRejectedValue(new ApiError("Forbidden", 403));

    await expect(authenticatedRequest("/system/audit-logs")).rejects.toMatchObject({
      status: 403,
    });
    expect(mocks.refreshAccessToken).not.toHaveBeenCalled();
  });
});
