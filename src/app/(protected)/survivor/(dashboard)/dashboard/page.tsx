import { AuthenticatedHome } from "@/components/survivor/authenticated-home";
import { DashboardServiceError } from "@/components/survivor/dashboard-service-error";
import { listCases } from "@/features/cases/server";
import { ApiError } from "@/lib/api/client";
import { requireCurrentUser } from "@/lib/auth/dal";

export default async function SurvivorDashboardPage() {
  const user = await requireCurrentUser();
  let cases;

  try {
    cases = await listCases();
  } catch (error) {
    if (error instanceof ApiError && (error.status === 503 || error.status === 504)) {
      return <DashboardServiceError />;
    }
    throw error;
  }

  return <AuthenticatedHome alias={user.survivor_alias} cases={cases} />;
}
