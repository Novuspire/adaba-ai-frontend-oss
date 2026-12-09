import { describe, expect, it } from "vitest";

import { canAccessDashboard, getAllowedPostLoginPath } from "@/lib/auth/routing";
import type { UserWithRole } from "@/lib/auth/types";

const survivor: UserWithRole = {
  id: "owner-user-id",
  email: "owner@example.invalid",
  first_name: "Test",
  last_name: "Owner",
  date_added: "2026-10-12T00:00:00Z",
  last_updated: "2026-10-12T00:00:00Z",
  role: "survivor",
};

describe("dashboard role routing", () => {
  it("denies cross-dashboard access to ordinary accounts", () => {
    expect(canAccessDashboard(survivor, "survivor")).toBe(true);
    expect(canAccessDashboard(survivor, "organisation")).toBe(false);
    expect(canAccessDashboard(survivor, "lawyer")).toBe(false);
    expect(getAllowedPostLoginPath(survivor, "/organisation/dashboard"))
      .toBe("/survivor/dashboard");
  });

  it("allows only the configured account ID across dashboards", () => {
    expect(canAccessDashboard(survivor, "organisation", "owner-user-id")).toBe(true);
    expect(canAccessDashboard(survivor, "lawyer", "owner-user-id")).toBe(true);
    expect(canAccessDashboard(survivor, "organisation", "someone-else")).toBe(false);
    expect(getAllowedPostLoginPath(survivor, "/organisation/dashboard", "owner-user-id"))
      .toBe("/organisation/dashboard");
  });

  it("keeps staff within their own dashboards", () => {
    const lawyer: UserWithRole = { ...survivor, id: "lawyer-user-id", role: "lawyer" };
    const organisation: UserWithRole = { ...survivor, id: "org-user-id", role: "organisation" };
    expect(canAccessDashboard(lawyer, "lawyer")).toBe(true);
    expect(canAccessDashboard(lawyer, "organisation")).toBe(false);
    expect(canAccessDashboard(organisation, "organisation")).toBe(true);
    expect(canAccessDashboard(organisation, "survivor")).toBe(false);
    expect(getAllowedPostLoginPath(organisation, "/survivor/cases"))
      .toBe("/organisation/dashboard");
  });
});
