import "server-only";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { getUser } from "@/features/users/server";
import type { User } from "@/features/users/types";
import { notificationPageSchema, preferenceSchema, searchResultSchema, type Dashboard, type SearchResult, type NotificationPage, type Preferences } from "./schemas";
const message = (e: unknown) => e instanceof Error ? e.message : "This information could not be loaded. Please try again.";
export async function loadSearch(dashboard: Dashboard, params: Record<string, string | string[] | undefined>) {
  await requireDashboardAccess(dashboard);
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const rawOffset = Number(params.offset ?? 0); const offset = Number.isInteger(rawOffset) && rawOffset >= 0 && rawOffset <= 10000 ? rawOffset : 0;
  let results: SearchResult | null = null, error: string | null = null;
  if (query.length >= 2) try { results = searchResultSchema.parse(await authenticatedRequest(`/workspace/search?${new URLSearchParams({ dashboard, q: query, offset: String(offset) })}`)); } catch (e) { error = message(e); }
  return { dashboard, query, results, error };
}
export async function loadNotifications(dashboard: Dashboard) {
  await requireDashboardAccess(dashboard);
  let initialData: NotificationPage | null = null, initialError: string | null = null;
  try { initialData = notificationPageSchema.parse(await authenticatedRequest(`/workspace/notifications?dashboard=${dashboard}`)); } catch (e) { initialError = message(e); }
  return { dashboard, initialData, initialError };
}
export async function loadSettings(dashboard: Dashboard) {
  await requireDashboardAccess(dashboard);
  let user: User | null = null, preferences: Preferences | null = null, error: string | null = null;
  try { user = await getUser(); preferences = preferenceSchema.parse(await authenticatedRequest("/workspace/preferences")); } catch (e) { error = message(e); }
  return { dashboard, user, preferences, error };
}
