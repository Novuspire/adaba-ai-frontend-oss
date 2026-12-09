import { z } from "zod";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { authenticatedRequest } from "@/lib/auth/dal";
export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const id = z.string().uuid().parse((await context.params).id);
    const payload = await readInvitationBody(request, 200000);
    const response = apiRouteSuccess(await authenticatedRequest(`/transcriptions/recordings/${id}/complete`, { method: "POST", body: JSON.stringify(payload) }, { persistRefresh: true }));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}
