import { describe, expect, it } from "vitest";

import { loginFormSchema, registerFormSchema } from "@/features/auth/form-schemas";

describe("authentication form schemas", () => {
  it("normalizes a valid login email", () => {
    expect(loginFormSchema.parse({
      email: "  person@example.com ",
      password: "secret",
    }).email).toBe("person@example.com");
  });

  it("requires matching passwords and accepted terms", () => {
    const result = registerFormSchema.safeParse({
      firstName: "Ada",
      lastName: "Bello",
      email: "ada@example.com",
      password: "secret",
      confirmPassword: "different",
      acceptedTerms: false,
    });

    expect(result.success).toBe(false);
  });
});
