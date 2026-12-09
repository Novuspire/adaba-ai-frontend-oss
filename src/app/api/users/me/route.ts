import { requireSameOrigin } from "@/lib/api/same-origin";
import { type NextRequest } from "next/server";

import { getUser, updateUser } from "@/features/users/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function GET() {
  return withApiRoute(async () => apiRouteSuccess(await getUser(true)));
}

export function PATCH(request: NextRequest) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    return apiRouteSuccess(await updateUser(await request.json()));
  });
}
