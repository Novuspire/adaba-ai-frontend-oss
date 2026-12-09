import { apiRequest, type ApiRequestInit } from "@/lib/api/client";
import { parseApiResponse } from "@/lib/api/validation";
import {
  authMessageResponseSchema,
  authUserSchema,
  tokenRefreshResponseSchema,
  tokenResponseSchema,
} from "@/lib/auth/schemas";
import type {
  AuthUser,
  MessageResponse,
  SignInPayload,
  SignUpPayload,
  TokenRefreshResponse,
  TokenResponse,
} from "@/lib/auth/types";

function jsonBody(value: unknown) {
  return JSON.stringify(value);
}

export async function signUp(payload: SignUpPayload, audience: "survivor" | "lawyer" = "survivor") {
  const response = await apiRequest<unknown>(audience === "lawyer" ? "/auth/signup/lawyer" : "/auth/signup", {
    method: "POST",
    body: jsonBody(payload),
  });
  return parseApiResponse(tokenResponseSchema, response) satisfies TokenResponse;
}

export async function signIn(payload: SignInPayload) {
  const response = await apiRequest<unknown>("/auth/signin", {
    method: "POST",
    body: jsonBody(payload),
  });
  return parseApiResponse(tokenResponseSchema, response) satisfies TokenResponse;
}

export async function refreshAccessToken(refreshToken: string) {
  const response = await apiRequest<unknown>("/auth/refresh", {
    method: "POST",
    body: jsonBody({ refresh_token: refreshToken }),
  });
  return parseApiResponse(tokenRefreshResponseSchema, response) satisfies TokenRefreshResponse;
}

export async function revokeSession(refreshToken: string) {
  const response = await apiRequest<unknown>("/auth/logout", {
    method: "POST",
    body: jsonBody({ refresh_token: refreshToken }),
  });
  return parseApiResponse(authMessageResponseSchema, response) satisfies MessageResponse;
}

export async function getAuthenticatedUser(accessToken: string) {
  const response = await apiRequest<unknown>("/auth/me", {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  return parseApiResponse(authUserSchema, response) satisfies AuthUser;
}

export async function requestPasswordReset(email: string) {
  const response = await apiRequest<unknown>("/auth/change-password/request", {
    method: "POST",
    body: jsonBody({ email }),
  });
  return parseApiResponse(authMessageResponseSchema, response) satisfies MessageResponse;
}

export async function confirmPasswordReset(payload: {
  email?: string;
  otp: string;
  new_password: string;
}) {
  const response = await apiRequest<unknown>("/auth/change-password/confirm", {
    method: "POST",
    body: jsonBody(payload),
  });
  return parseApiResponse(authMessageResponseSchema, response) satisfies MessageResponse;
}

export function authenticatedApiRequest<T>(
  path: string,
  accessToken: string,
  init: ApiRequestInit = {},
) {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${accessToken}`);

  return apiRequest<T>(path, { ...init, headers });
}
