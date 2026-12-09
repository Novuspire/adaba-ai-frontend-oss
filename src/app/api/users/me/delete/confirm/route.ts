import { type NextRequest } from "next/server";

import { confirmAccountDeletion } from "@/features/users/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function POST(request: NextRequest) {
  return withApiRoute(async () => apiRouteSuccess(
    await confirmAccountDeletion(await request.json()),
  ));
}
