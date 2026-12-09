import { cache } from "react";
import { redirect } from "next/navigation";

import { ApiError, apiRequest, type ApiRequestInit } from "@/lib/api/client";
import { LOGIN_PATH } from "@/lib/auth/constants";
import { canAccessDashboard, getAuthenticatedHomePath, withResolvedRole } from "@/lib/auth/routing";
import {
  authenticatedApiRequest,
  refreshAccessToken,
} from "@/lib/auth/service";
import type { AuthUser, UserRole } from "@/lib/auth/types";
import { getSessionTokens } from "@/lib/auth/session";
import { setRefreshedAccessToken } from "@/lib/auth/session";

function isAuthenticationError(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

type AuthenticatedRequestOptions = {
  persistRefresh?: boolean;
};

export async function authenticatedRequest<T>(
  path: string,
  init: ApiRequestInit = {},
  options: AuthenticatedRequestOptions = {},
) {
  const { accessToken, refreshToken } = await getSessionTokens();

  if (accessToken) {
    try {
      return await authenticatedApiRequest<T>(path, accessToken, init);
    } catch (error) {
      if (!isAuthenticationError(error)) throw error;
    }
  }

  if (!refreshToken) {
    throw new ApiError("Authentication is required.", 401);
  }

  const refreshed = await refreshAccessToken(refreshToken);
  if (options.persistRefresh) {
    await setRefreshedAccessToken(refreshed.access_token);
  }
  return authenticatedApiRequest<T>(path, refreshed.access_token, init);
}

export async function authenticatedDownload(path: string) {
  const { accessToken, refreshToken } = await getSessionTokens();
  const download = (token: string) => apiRequest<{ bytes: ArrayBuffer; contentType: string | null }>(path,
    { headers: { authorization: `Bearer ${token}` } }, "binary");
  if (accessToken) {
    try { return await download(accessToken); }
    catch (error) { if (!isAuthenticationError(error)) throw error; }
  }
  if (!refreshToken) throw new ApiError("Authentication is required.", 401);
  const refreshed = await refreshAccessToken(refreshToken);
  await setRefreshedAccessToken(refreshed.access_token);
  return download(refreshed.access_token);
}

export const getCurrentUser = cache(async () => {
  try {
    return withResolvedRole(await authenticatedRequest<AuthUser>("/auth/me"));
  } catch (error) {
    if (isAuthenticationError(error)) return null;
    throw error;
  }
});

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) redirect(LOGIN_PATH);

  return user;
}

export async function requireDashboardAccess(role: UserRole) {
  const user = await requireCurrentUser();
  if (!canAccessDashboard(user, role, process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
    redirect(getAuthenticatedHomePath(user.role));
  }
  return user;
}
