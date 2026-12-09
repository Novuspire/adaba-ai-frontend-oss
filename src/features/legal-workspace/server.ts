import "server-only";
import { caseThread } from "@/features/case-messaging/schemas";
import { z } from "zod";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { legalPageSchema, legalDetailSchema, dashboardSchema } from "./schemas";
import { legalCasesInput, readLegalCasesInput } from "./navigation";

export async function loadLegalCases(params: Record<string, string | string[] | undefined>) {
  await requireDashboardAccess("lawyer");
  const parsed = legalCasesInput.safeParse(params);
  const input = readLegalCasesInput(params);
  try {
    if (!parsed.success) throw new ApiError("Invalid case filter. Reload cases to reset the view.", 400);
    const page = legalPageSchema.parse(await authenticatedRequest(`/review/legal/cases?${new URLSearchParams(Object.entries(input).map(([key, value]) => [key, String(value)]))}`));
    return { page, input, error: null };
  } catch (error) { return { page: null, input, error: error instanceof ApiError ? error.message : "Cases could not be loaded. Please try again." }; }
}

export async function loadLegalCase(caseId: string, openMessages: boolean) {
  await requireDashboardAccess("lawyer");
  const detail = legalDetailSchema.parse(await authenticatedRequest(`/review/legal/cases/${caseId}`, { cache: "no-store" }));
  if (openMessages) {
    try {
      detail.communication = caseThread.parse(await authenticatedRequest(`/cases/${caseId}/communication`, { cache: "no-store" }));
    } catch { /* The Messages tab can retry independently. */ }
  }
  return detail;
}
export async function loadLegalDashboard() {
  await requireDashboardAccess("lawyer");
  return dashboardSchema.parse(await authenticatedRequest("/review/legal/dashboard"));
}

export async function loadLegalReviewQueue(params: Record<string, string | string[] | undefined>) {
  await requireDashboardAccess("lawyer");
  const parsed = z.coerce.number().int().min(0).safeParse(params.offset ?? 0);
  const offset = parsed.success ? parsed.data : 0;
  try {
    const page = legalPageSchema.parse(await authenticatedRequest(`/review/legal/cases?filter=needs-review&sort=recent&offset=${offset}`));
    return { page, error: null };
  } catch (error) { return { page: null, error: error instanceof ApiError ? error.message : "The review queue could not be loaded. Please try again." }; }
}
