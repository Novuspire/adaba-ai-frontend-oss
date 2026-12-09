import "server-only";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { casesPageSchema, optionsSchema, listInput, organisationCase } from "./schemas";
import { parseCaseListQuery } from "./paths";
export async function loadOrganisationCases(params: Record<string, string | string[] | undefined>) {
  await requireDashboardAccess("organisation");
  const parsed = parseCaseListQuery(params);
  const input = parsed.success ? parsed.data : listInput.parse({});
  try {
    if (!parsed.success) throw new ApiError("Invalid case filter or page. Reload cases to reset the view.", 400);
    const query = new URLSearchParams(Object.entries(input).map(([key, value]) => [key, String(value)]));
    const page = casesPageSchema.parse(await authenticatedRequest(`/review/organisation/cases?${query}`));
    return { page, input, error: null };
  } catch (error) {
    return { page: null, input, error: error instanceof ApiError ? error.message : "Cases could not be loaded. Please try again." };
  }
}

export async function loadOrganisationCase(caseId: string) {
  await requireDashboardAccess("organisation");
  const [record, options] = await Promise.all([
    authenticatedRequest(`/review/organisation/cases/${caseId}`).then(organisationCase.parse),
    authenticatedRequest("/review/organisation/options").then(optionsSchema.parse),
  ]);
  return { record, options };
}
