import "server-only";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { ApiError } from "@/lib/api/client";
import { reviewCaseListSchema, workspaceSchema } from "./schemas";

export async function requireDocumentAccess() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Please sign in to view case documents.", 401);
  if (!["organisation", "lawyer"].some((role) => canAccessDashboard(user,
    role as "organisation" | "lawyer", process.env.ADABA_DASHBOARD_OWNER_USER_ID))) {
    throw new ApiError("Staff or lawyer access is required.", 403);
  }
}

export async function loadPreparation(caseId?: string) {
  try {
    const cases = reviewCaseListSchema.parse(await authenticatedRequest("/review/cases"));
    // Never silently select another case when a requested ID is inaccessible.
    const selected = caseId ? cases.find((item) => item.id === caseId) : cases[0];
    if (caseId && !selected) throw new ApiError("This case is not available to your account.", 404);
    const workspace = selected ? workspaceSchema.parse(await authenticatedRequest(`/review/cases/${selected.id}/documents`)) : null;
    return { cases, selectedId: selected?.id ?? null, workspace, error: null };
  } catch (error) {
    return { cases: [], selectedId: null, workspace: null,
      error: error instanceof ApiError ? error.message : "Documents could not be loaded. Please try again." };
  }
}
