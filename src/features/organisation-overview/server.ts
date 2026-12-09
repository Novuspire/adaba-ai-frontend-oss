import "server-only";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { overviewSchema } from "./schemas";
export async function loadOrganisationOverview() {
  await requireDashboardAccess("organisation");
  try {
    return { initialOverview: overviewSchema.parse(await authenticatedRequest("/review/organisation/dashboard")), initialError: null };
  } catch (error) {
    return { initialOverview: null, initialError: error instanceof Error ? error.message : "Overview could not be loaded." };
  }
}
