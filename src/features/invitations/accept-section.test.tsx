// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: mocks.request }));
import { InvitationAcceptSection } from "@/components/auth/invitation-accept-section";
const token = "a".repeat(43);
const preview = {
  role: "lawyer",
  email_hint: "l***@example.com",
  existing_account: false,
  expires_at: "2026-10-20",
};
beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, "", `/invitations/accept#token=${token}`);
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});
describe("invitation acceptance form", () => {
  it("confirms passwords and sends only recipient fields before directing lawyers to sign in", async () => {
    mocks.request
      .mockResolvedValueOnce(preview)
      .mockResolvedValueOnce({
        message: "Accepted",
        role: "lawyer",
        user_created: true,
      });
    render(<InvitationAcceptSection />);
    await screen.findByLabelText("First name");
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Fictional" },
    });
    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Lawyer" },
    });
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
      target: { value: "Chosen-test-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "Different-test-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Passwords do not match.",
    );
    expect(mocks.request).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "Chosen-test-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    const link = await screen.findByRole("link", {
      name: "Continue to sign in",
    });
    expect(link).toHaveAttribute("href", "/login/lawyer");
    expect(JSON.parse(mocks.request.mock.calls[1][1].body)).toEqual({
      token,
      first_name: "Fictional",
      last_name: "Lawyer",
      password: "Chosen-test-password",
    });
    expect(window.location.hash).toBe("");
  });
  it("does not ask an existing account to replace its password, and displays ownership errors", async () => {
    mocks.request
      .mockResolvedValueOnce({ ...preview, existing_account: true })
      .mockRejectedValueOnce(
        new Error(
          "Sign in with the invited email, then reopen this invitation.",
        ),
      );
    render(<InvitationAcceptSection />);
    await screen.findByRole("button", { name: "Accept invitation" });
    expect(
      screen.queryByLabelText("Password", { exact: true }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign in with the invited email",
    );
    expect(JSON.parse(mocks.request.mock.calls[1][1].body)).toEqual({ token });
  });
  it("shows an invalid-link error without an acceptance form", async () => {
    mocks.request.mockRejectedValueOnce(new Error("Invitation expired."));
    render(<InvitationAcceptSection />);
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Invitation expired.",
      ),
    );
    expect(
      screen.queryByRole("button", { name: "Accept invitation" }),
    ).not.toBeInTheDocument();
  });
});
