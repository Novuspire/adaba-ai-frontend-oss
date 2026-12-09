import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

import { AUTH_COOKIE_NAMES } from "@/lib/auth/constants";

const ACCESS_TOKEN_FALLBACK_MAX_AGE = 15 * 60;
const REFRESH_TOKEN_FALLBACK_MAX_AGE = 30 * 24 * 60 * 60;

type SessionTokens = {
  accessToken?: string;
  refreshToken?: string;
};

function getJwtMaxAge(token: string, fallback: number) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return fallback;

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: number;
    };

    if (typeof decoded.exp !== "number") return fallback;
    return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000));
  } catch {
    return fallback;
  }
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getSessionTokens(): Promise<SessionTokens> {
  const cookieStore = await cookies();

  return {
    accessToken: cookieStore.get(AUTH_COOKIE_NAMES.accessToken)?.value,
    refreshToken: cookieStore.get(AUTH_COOKIE_NAMES.refreshToken)?.value,
  };
}

export async function setAuthSession(tokens: {
  accessToken: string;
  refreshToken: string;
}) {
  const cookieStore = await cookies();

  cookieStore.set(
    AUTH_COOKIE_NAMES.accessToken,
    tokens.accessToken,
    cookieOptions(getJwtMaxAge(tokens.accessToken, ACCESS_TOKEN_FALLBACK_MAX_AGE)),
  );
  cookieStore.set(
    AUTH_COOKIE_NAMES.refreshToken,
    tokens.refreshToken,
    cookieOptions(getJwtMaxAge(tokens.refreshToken, REFRESH_TOKEN_FALLBACK_MAX_AGE)),
  );
  await rotateSessionRevision();
}

// This public nonce carries no credentials or identity. Other tabs use it only
// to discard a page rendered for a different sign-in; the server authorizes all requests.
export async function rotateSessionRevision() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAMES.sessionRevision, randomUUID(), {
    ...cookieOptions(REFRESH_TOKEN_FALLBACK_MAX_AGE),
    httpOnly: false,
  });
}

export async function getSessionRevision() {
  return (await cookies()).get(AUTH_COOKIE_NAMES.sessionRevision)?.value ?? null;
}

export async function setRefreshedAccessToken(accessToken: string) {
  const cookieStore = await cookies();
  cookieStore.set(
    AUTH_COOKIE_NAMES.accessToken,
    accessToken,
    cookieOptions(getJwtMaxAge(accessToken, ACCESS_TOKEN_FALLBACK_MAX_AGE)),
  );
}

export async function clearAuthSession() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAMES.accessToken);
  cookieStore.delete(AUTH_COOKIE_NAMES.refreshToken);
  await rotateSessionRevision();
}
