import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
  setAuthSession: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/service", () => ({
  confirmPasswordReset: vi.fn(),
  refreshAccessToken: vi.fn(),
  requestPasswordReset: vi.fn(),
  revokeSession: vi.fn(),
  signIn: mocks.signIn,
  signUp: mocks.signUp,
}));
vi.mock("@/lib/auth/session", () => ({
  clearAuthSession: vi.fn(),
  getSessionTokens: vi.fn(),
  setAuthSession: mocks.setAuthSession,
  setRefreshedAccessToken: vi.fn(),
}));

import {
  signInAction,
  signUpAction,
} from "@/features/auth/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/lib/auth/types";

const authResponse = {
  access_token: "access-token",
  refresh_token: "refresh-token",
  token_type: "bearer",
  user: {
    id: "892c1552-5214-4b30-b74d-f574ec811340",
    email: "survivor@example.com",
    first_name: "Ada",
    last_name: "Bello",
    date_added: "2026-09-14T10:00:00Z",
    last_updated: "2026-09-14T10:00:00Z",
  },
};

describe("authentication actions", () => {
  beforeEach(() => {
    mocks.redirect.mockReset();
    mocks.setAuthSession.mockReset();
    mocks.signIn.mockReset();
    mocks.signUp.mockReset();
  });

  it("creates a secure session after login and redirects the survivor", async () => {
    mocks.signIn.mockResolvedValue(authResponse);

    const formData = new FormData();
    formData.set("email", "SURVIVOR@example.com");
    formData.set("password", "secret123");
    await signInAction(INITIAL_AUTH_ACTION_STATE, formData);

    expect(mocks.signIn).toHaveBeenCalledWith({
      email: "survivor@example.com",
      password: "secret123",
    });
    expect(mocks.setAuthSession).toHaveBeenCalledWith({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("/survivor/dashboard");
  });

  it("rejects survivor credentials on the organization sign-in page before creating a session", async () => {
    mocks.signIn.mockResolvedValue(authResponse);
    const formData = new FormData();
    formData.set("email", "survivor@example.com");
    formData.set("password", "secret123");
    formData.set("audience", "organisation");

    const result = await signInAction(INITIAL_AUTH_ACTION_STATE, formData);

    expect(result.status).toBe("error");
    expect(mocks.setAuthSession).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("ignores a survivor's requested organization redirect on ordinary login", async () => {
    mocks.signIn.mockResolvedValue(authResponse);
    const formData = new FormData();
    formData.set("email", "survivor@example.com");
    formData.set("password", "secret123");
    formData.set("redirectTo", "/organisation/dashboard");

    await signInAction(INITIAL_AUTH_ACTION_STATE, formData);

    expect(mocks.redirect).toHaveBeenCalledWith("/survivor/dashboard");
  });

  it("registers a survivor, creates a session, and opens consent step one", async () => {
    mocks.signUp.mockResolvedValue(authResponse);

    const formData = new FormData();
    formData.set("firstName", "Ada");
    formData.set("lastName", "Bello");
    formData.set("survivorAlias", "  Riverbird  ");
    formData.set("email", "survivor@example.com");
    formData.set("password", "secret123");
    formData.set("confirmPassword", "secret123");
    await signUpAction(INITIAL_AUTH_ACTION_STATE, formData);

    expect(mocks.signUp).toHaveBeenCalledWith({
      email: "survivor@example.com",
      password: "secret123",
      first_name: "Ada",
      last_name: "Bello",
      survivor_alias: "Riverbird",
    });
    expect(mocks.setAuthSession).toHaveBeenCalledWith({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("/survivor/reports/new");
  });
  it("registers a survivor who leaves the alias blank", async () => {
    mocks.signUp.mockResolvedValue(authResponse);
    const form = new FormData();
    Object.entries({ email: "survivor@example.com", password: "secret123", survivorAlias: "" })
      .forEach(([name, value]) => form.set(name, value));
    await signUpAction(INITIAL_AUTH_ACTION_STATE, form);
    expect(mocks.signUp).toHaveBeenCalledWith({ email: "survivor@example.com", password: "secret123" });
  });
  it("registers lawyers through the fixed lawyer endpoint and opens their profile", async () => {
    mocks.signUp.mockResolvedValue({ ...authResponse, user: { ...authResponse.user, role: "lawyer" } });
    const data = new FormData();
    Object.entries({ audience: "lawyer", firstName: "Ada", lastName: "Bello", email: "LAWYER@example.com", password: "fictional-pass-123", confirmPassword: "fictional-pass-123", acceptedTerms: "true" }).forEach(([key, value]) => data.set(key, value));
    await signUpAction(INITIAL_AUTH_ACTION_STATE, data);
    expect(mocks.signUp).toHaveBeenCalledWith({ first_name: "Ada", last_name: "Bello", email: "lawyer@example.com", password: "fictional-pass-123" }, "lawyer");
    expect(mocks.redirect).toHaveBeenCalledWith("/legal/profile");
  });

  it("requires lawyer password strength, matching confirmation and accepted terms", async () => {
    for (const changes of [{ password: "short", confirmPassword: "short" }, { acceptedTerms: "false" }, { confirmPassword: "different" }]) {
      const data = new FormData();
      Object.entries({ audience: "lawyer", firstName: "Ada", lastName: "Bello", email: "lawyer@example.com", password: "fictional-pass-123", confirmPassword: "fictional-pass-123", acceptedTerms: "true", ...changes }).forEach(([key, value]) => data.set(key, value));
      expect((await signUpAction(INITIAL_AUTH_ACTION_STATE, data)).status).toBe("error");
    }
    expect(mocks.signUp).not.toHaveBeenCalled();
    expect(mocks.setAuthSession).not.toHaveBeenCalled();
  });

});
