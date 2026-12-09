import { describe, expect, it } from "vitest";

import {
  passwordResetConfirmFormSchema,
  passwordResetRequestFormSchema,
} from "@/features/auth/form-schemas";

describe("password reset form schemas", () => {
  it("normalizes a valid recovery email", () => {
    expect(
      passwordResetRequestFormSchema.parse({ email: "  ADA@example.com " }),
    ).toEqual({ email: "ADA@example.com" });
  });

  it("requires a valid verification code and matching passwords", () => {
    const result = passwordResetConfirmFormSchema.safeParse({
      otp: "12",
      newPassword: "secret123",
      confirmPassword: "different123",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.otp).toBeDefined();
      expect(result.error.flatten().fieldErrors.confirmPassword).toBeDefined();
    }
  });

  it("accepts a valid code and matching password", () => {
    expect(
      passwordResetConfirmFormSchema.parse({
        otp: "123456",
        newPassword: "secret123",
        confirmPassword: "secret123",
      }),
    ).toEqual({
      otp: "123456",
      newPassword: "secret123",
      confirmPassword: "secret123",
    });
  });
});
