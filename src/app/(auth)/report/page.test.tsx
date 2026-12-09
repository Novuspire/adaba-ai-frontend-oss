import { beforeEach, expect, it, vi } from "vitest";
import ReportEntryPage from "./page";
import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({ user: vi.fn(), redirect: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
beforeEach(() => { vi.clearAllMocks(); });

it("opens registration with a path back to the reporting wizard for signed-out visitors", async () => {
  mocks.user.mockResolvedValue(null);
  await ReportEntryPage();
  expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith("/login?tab=register&redirectTo=%2Fsurvivor%2Freports%2Fnew");
});
it("opens the consent step for a signed-in survivor", async () => {
  mocks.user.mockResolvedValue({ id: "survivor", role: "survivor" });
  await ReportEntryPage();
  expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith("/survivor/reports/new");
});
it("offers recovery when the session cannot be checked instead of treating an outage as a signed-out session", async () => {
  mocks.user.mockRejectedValue(new ApiError("Unavailable", 503));
  const result = await ReportEntryPage();
  expect(result).toBeTruthy();
  expect(mocks.redirect).not.toHaveBeenCalled();
});
