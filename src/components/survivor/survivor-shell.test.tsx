// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SurvivorShell } from "./survivor-shell";
vi.mock("next/navigation", () => ({ usePathname: () => "/survivor/dashboard" }));
vi.mock("@/components/workspace/header-tools", () => ({ HeaderSearch: () => null, HeaderNotifications: () => null }));
vi.mock("@/features/auth", () => ({ logoutAction: vi.fn() }));
afterEach(cleanup);
it("uses the alias for the profile label and avatar initials", () => {
  render(<SurvivorShell user={{ alias: "Blue River" }}>Test dashboard</SurvivorShell>);
  expect(screen.getByRole("link", { name: "Open profile for Blue River" })).toHaveTextContent("BR");
});
it("uses a neutral profile label without an alias", () => {
  render(<SurvivorShell user={{ alias: null }}>Test dashboard</SurvivorShell>);
  expect(screen.getByRole("link", { name: "Open profile for Survivor" })).toHaveTextContent("S");
});
