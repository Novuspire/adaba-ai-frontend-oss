import { requireSameOrigin } from "@/lib/api/same-origin";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { authenticatedRequest } from "@/lib/auth/dal";
export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const { id } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return apiRouteSuccess({ message: "Recording was not found." }, 404);
    const data = await authenticatedRequest(`/transcriptions/${id}/start`, { method: "POST" }, { persistRefresh: true });
    const response = apiRouteSuccess(data);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}
