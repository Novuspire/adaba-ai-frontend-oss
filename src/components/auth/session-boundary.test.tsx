// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ reload: vi.fn() }));
vi.mock("@/lib/auth/browser-session", async (original) => ({
  ...await original<typeof import("@/lib/auth/browser-session")>(), reloadSessionPage: mocks.reload,
}));
import { SessionBoundary } from "./session-boundary";
import { AUTH_COOKIE_NAMES } from "@/lib/auth/constants";

const setRevision = (value: string) => { document.cookie = `${AUTH_COOKIE_NAMES.sessionRevision}=${value}; path=/`; };
describe("cross-tab session boundary", () => {
  beforeEach(() => { vi.useFakeTimers(); mocks.reload.mockClear(); setRevision("staff-session"); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it("keeps the current account visible on ordinary focus and polling", () => {
    render(<SessionBoundary revision="staff-session"><p>Staff workspace</p></SessionBoundary>);
    fireEvent.focus(window);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByText("Staff workspace")).toBeInTheDocument();
    expect(mocks.reload).not.toHaveBeenCalled();
  });
  it("removes stale staff content when a lawyer signs in in another tab", () => {
    render(<SessionBoundary revision="staff-session"><p>Staff workspace</p></SessionBoundary>);
    setRevision("lawyer-session");
    fireEvent.focus(window);
    expect(screen.queryByText("Staff workspace")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your sign-in changed");
    expect(mocks.reload).toHaveBeenCalledOnce();
  });
  it("blocks an old tab's action before it can use the new account session", () => {
    const submit = vi.fn();
    render(<SessionBoundary revision="staff-session"><button onClick={submit}>Assign case</button></SessionBoundary>);
    setRevision("other-session");
    fireEvent.click(screen.getByRole("button", { name: "Assign case" }));
    expect(submit).not.toHaveBeenCalled();
    expect(mocks.reload).toHaveBeenCalledOnce();
  });
  it("detects a sign-out without needing a click or focus event", () => {
    render(<SessionBoundary revision="staff-session"><p>Case records</p></SessionBoundary>);
    setRevision("signed-out");
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText("Case records")).not.toBeInTheDocument();
    expect(mocks.reload).toHaveBeenCalledOnce();
  });
});
