import { initiateAccountDeletion } from "@/features/users/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function POST() {
  return withApiRoute(async () => apiRouteSuccess(await initiateAccountDeletion()));
}
