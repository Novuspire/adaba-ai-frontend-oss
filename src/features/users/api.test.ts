import { afterEach, expect, it, vi } from "vitest";
import { browserApiRequest } from "@/lib/api/browser";
import { fetchCurrentUser, patchCurrentUser } from "./api";
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: vi.fn() }));
afterEach(() => vi.resetAllMocks());
const profile = { id: "5a4f6e98-5985-4ac9-b91c-13099749ecb0", email: "survivor@example.com", first_name: null, last_name: null, survivor_alias: "Riverbird", date_added: "2026-11-30T10:00:00Z", last_updated: "2026-11-30T10:00:00Z" };

it("preserves the saved alias when loading and updating the profile", async () => {
  vi.mocked(browserApiRequest).mockResolvedValue(profile);
  expect((await fetchCurrentUser()).survivor_alias).toBe("Riverbird");
  expect((await patchCurrentUser({ survivor_alias: "  Riverbird  " })).survivor_alias).toBe("Riverbird");
  expect(browserApiRequest).toHaveBeenLastCalledWith("/api/users/me", { method: "PATCH", body: JSON.stringify({ survivor_alias: "Riverbird" }) });
  await patchCurrentUser({ survivor_alias: "  " });
  expect(browserApiRequest).toHaveBeenLastCalledWith("/api/users/me", { method: "PATCH", body: JSON.stringify({ survivor_alias: null }) });
});

it("rejects invalid aliases before sending a request", async () => {
  for (const survivor_alias of ["x".repeat(121), "two\nlines", "hidden\x00value"]) {
    await expect(patchCurrentUser({ survivor_alias })).rejects.toThrow();
  }
  expect(browserApiRequest).not.toHaveBeenCalled();
});
