import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  confirmPasswordReset,
  requestPasswordReset,
  signIn,
  signUp,
} from "@/lib/auth/service";

const API_URL = "http://127.0.0.1:8000";
const server = setupServer();
const user = {
  id: "892c1552-5214-4b30-b74d-f574ec811340",
  email: "survivor@example.com",
  first_name: "Ada",
  last_name: "Bello",
  date_added: "2026-09-14T10:00:00Z",
  last_updated: "2026-09-14T10:00:00Z",
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("authentication service", () => {
  it("uses the separate public lawyer registration endpoint", async () => {
    server.use(http.post(`${API_URL}/auth/signup/lawyer`, async ({ request }) => {
      expect(await request.json()).toMatchObject({ email: "lawyer@example.com" });
      return HttpResponse.json({ access_token: "access-token", refresh_token: "refresh-token", token_type: "bearer", user: { ...user, role: "lawyer" } });
    }));
    await expect(signUp({ email: "lawyer@example.com", password: "fictional-pass-123" }, "lawyer")).resolves.toMatchObject({ user: { role: "lawyer" } });
  });

  it("sends login credentials to the sign-in endpoint", async () => {
    server.use(http.post(`${API_URL}/auth/signin`, async ({ request }) => {
      expect(await request.json()).toEqual({
        email: "survivor@example.com",
        password: "secret123",
      });
      return HttpResponse.json({
        access_token: "access-token",
        refresh_token: "refresh-token",
        token_type: "bearer",
        user,
      });
    }));

    await expect(signIn({
      email: "survivor@example.com",
      password: "secret123",
    })).resolves.toMatchObject({
      access_token: "access-token",
      user: { email: "survivor@example.com" },
    });
  });

  it("maps registration names to the backend contract", async () => {
    server.use(http.post(`${API_URL}/auth/signup`, async ({ request }) => {
      expect(await request.json()).toEqual({
        email: "survivor@example.com",
        password: "secret123",
        first_name: "Ada",
        last_name: "Bello",
      });
      return HttpResponse.json({
        access_token: "access-token",
        refresh_token: "refresh-token",
        user,
      }, { status: 201 });
    }));

    await expect(signUp({
      email: "survivor@example.com",
      password: "secret123",
      first_name: "Ada",
      last_name: "Bello",
    })).resolves.toMatchObject({ token_type: "bearer" });
  });

  it("rejects malformed successful responses before creating a session", async () => {
    server.use(http.post(`${API_URL}/auth/signin`, () => HttpResponse.json({
      access_token: "access-token",
    })));

    await expect(signIn({
      email: "survivor@example.com",
      password: "secret123",
    })).rejects.toMatchObject({
      status: 502,
      message: "The service returned an unexpected response.",
    });
  });

  it("requests a password reset OTP using the Swagger payload", async () => {
    server.use(http.post(
      `${API_URL}/auth/change-password/request`,
      async ({ request }) => {
        expect(await request.json()).toEqual({
          email: "survivor@example.com",
        });
        return HttpResponse.json({ message: "Code sent" });
      },
    ));

    await expect(requestPasswordReset("survivor@example.com")).resolves.toEqual({
      message: "Code sent",
    });
  });

  it("confirms a password reset using the OTP and new password", async () => {
    server.use(http.post(
      `${API_URL}/auth/change-password/confirm`,
      async ({ request }) => {
        expect(await request.json()).toEqual({
          email: "survivor@example.com",
          otp: "123456",
          new_password: "new-secret",
        });
        return HttpResponse.json({ message: "Password updated" });
      },
    ));

    await expect(confirmPasswordReset({
      email: "survivor@example.com",
      otp: "123456",
      new_password: "new-secret",
    })).resolves.toEqual({ message: "Password updated" });
  });
});
