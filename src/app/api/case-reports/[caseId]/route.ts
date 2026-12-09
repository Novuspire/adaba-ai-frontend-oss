import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { type NextRequest } from "next/server";
import { caseSchema } from "@/features/cases/schemas";
import { reportDraftSchema } from "@/features/reports/schemas";
import { uuidSchema } from "@/lib/api/schemas";
import { authenticatedRequest } from "@/lib/auth/dal";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
type Context = { params: Promise<{ caseId: string }> };
export function PUT(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const id = uuidSchema.parse((await context.params).caseId);
    const payload = reportDraftSchema.parse(await readInvitationBody(request, 200000));
    const response = await authenticatedRequest<unknown>(`/case-reports/${id}`, {
      method: "PUT", body: JSON.stringify(payload),
    }, { persistRefresh: true });
    return apiRouteSuccess(caseSchema.parse(response));
  });
}
