import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  confirmPasswordReset: vi.fn(),
  requestPasswordReset: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/service", () => ({
  confirmPasswordReset: mocks.confirmPasswordReset,
  refreshAccessToken: vi.fn(),
  requestPasswordReset: mocks.requestPasswordReset,
  revokeSession: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({
  clearAuthSession: vi.fn(),
  getSessionTokens: vi.fn(),
  setAuthSession: vi.fn(),
  setRefreshedAccessToken: vi.fn(),
}));

import {
  confirmPasswordResetAction,
  requestPasswordResetAction,
} from "@/features/auth/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/lib/auth/types";

describe("password reset actions", () => {
  beforeEach(() => {
    mocks.confirmPasswordReset.mockReset();
    mocks.requestPasswordReset.mockReset();
  });

  it("requests a reset code for a normalized email", async () => {
    mocks.requestPasswordReset.mockResolvedValue({ message: "Code sent" });
    const formData = new FormData();
    formData.set("email", "  SURVIVOR@example.com ");

    const result = await requestPasswordResetAction(
      INITIAL_AUTH_ACTION_STATE,
      formData,
    );

    expect(mocks.requestPasswordReset).toHaveBeenCalledWith(
      "survivor@example.com",
    );
    expect(result).toEqual({ status: "success", message: "Code sent" });
  });

  it("confirms a reset code with the new password", async () => {
    mocks.confirmPasswordReset.mockResolvedValue({
      message: "Password updated",
    });
    const formData = new FormData();
    formData.set("email", "survivor@example.com");
    formData.set("otp", "123456");
    formData.set("newPassword", "secret123");

    const result = await confirmPasswordResetAction(
      INITIAL_AUTH_ACTION_STATE,
      formData,
    );

    expect(mocks.confirmPasswordReset).toHaveBeenCalledWith({
      email: "survivor@example.com",
      otp: "123456",
      new_password: "secret123",
    });
    expect(result).toEqual({
      status: "success",
      message: "Password updated",
    });
  });
});
