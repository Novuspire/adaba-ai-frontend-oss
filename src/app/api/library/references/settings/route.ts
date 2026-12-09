import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { ApiError } from "@/lib/api/client";
import { readLimitedBody } from "@/lib/api/limited-body";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";

function proxy(request: Request) {
  return withApiRoute(async () => {
    const write = request.method === "PATCH";
    if (write) requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in to manage the private library.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
      throw new ApiError("Organization staff manage the private library.", 403);
    }
    const body = write ? new TextDecoder().decode(await readLimitedBody(request, 2048)) : undefined;
    const settings = await authenticatedRequest("/library/references/settings",
      { method: request.method, body }, { persistRefresh: true });
    const response = apiRouteSuccess(settings);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}

export const GET = proxy;
export const PATCH = proxy;
