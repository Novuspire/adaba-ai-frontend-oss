import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ request: vi.fn(), tokens: vi.fn(), refresh: vi.fn(), persist: vi.fn() }));
vi.mock("@/lib/api/client", async (original) => ({ ...await original<typeof import("@/lib/api/client")>(), apiRequest: mocks.request }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/service", () => ({ refreshAccessToken: mocks.refresh }));
vi.mock("@/lib/auth/session", () => ({ getSessionTokens: mocks.tokens, setRefreshedAccessToken: mocks.persist }));
import { ApiError } from "@/lib/api/client";
import { authenticatedDownload } from "./dal";
describe("authenticated downloads", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.tokens.mockResolvedValue({ accessToken: "expired", refreshToken: "refresh" }); });
  it("refreshes an expired session once and preserves the binary response", async () => {
    const data = { bytes: new Uint8Array([255, 0]).buffer, contentType: "application/pdf" };
    mocks.request.mockRejectedValueOnce(new ApiError("Expired", 401)).mockResolvedValueOnce(data);
    mocks.refresh.mockResolvedValue({ access_token: "fresh" });
    expect(await authenticatedDownload("/document")).toBe(data);
    expect(mocks.persist).toHaveBeenCalledWith("fresh");
    expect(mocks.request).toHaveBeenLastCalledWith("/document", { headers: { authorization: "Bearer fresh" } }, "binary");
  });
  it("never refreshes away an access denial", async () => {
    mocks.request.mockRejectedValue(new ApiError("Forbidden", 403));
    await expect(authenticatedDownload("/document")).rejects.toMatchObject({ status: 403 });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
