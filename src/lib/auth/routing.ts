import { DEFAULT_AUTHENTICATED_PATH } from "@/lib/auth/constants";
import type { AuthUser, UserRole, UserWithRole } from "@/lib/auth/types";

export function resolveUserRole(role: string | null | undefined): UserRole {
  const normalizedRole = role?.trim().toLowerCase();

  if (normalizedRole === "lawyer" || normalizedRole === "legal") {
    return "lawyer";
  }

  if (normalizedRole === "organisation" || normalizedRole === "organization") {
    return "organisation";
  }

  return "survivor";
}

export function withResolvedRole(user: AuthUser): UserWithRole {
  return { ...user, role: resolveUserRole(user.role) };
}

export function getAuthenticatedHomePath(role: UserRole) {
  if (role === "lawyer") return "/legal/dashboard";
  if (role === "organisation") return "/organisation/dashboard";
  return DEFAULT_AUTHENTICATED_PATH;
}

export function canAccessDashboard(
  user: UserWithRole,
  dashboard: UserRole,
  ownerUserId?: string,
) {
  return user.role === dashboard || Boolean(ownerUserId && user.id === ownerUserId);
}

export function getAllowedPostLoginPath(
  user: UserWithRole,
  requestedPath: string | null | undefined,
  ownerUserId?: string,
) {
  const path = getSafeRedirectPath(requestedPath);
  if (!path) return getAuthenticatedHomePath(user.role);
  const section = path.split("/")[1];
  const dashboard = section === "survivor" ? "survivor" : section === "legal" ? "lawyer" : section === "organisation" ? "organisation" : null;
  if (dashboard && !canAccessDashboard(user, dashboard, ownerUserId)) return getAuthenticatedHomePath(user.role);
  return path;
}

export function getSafeRedirectPath(
  value: FormDataEntryValue | null | undefined,
) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  try {
    const baseUrl = new URL("https://adaba.invalid");
    const destination = new URL(value, baseUrl);

    if (destination.origin !== baseUrl.origin) return null;

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}
