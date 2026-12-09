import { deleteEvidence, updateEvidenceContext } from "@/features/evidence/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";

type Context = { params: Promise<{ caseId: string; evidenceId: string }> };

export function DELETE(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId, evidenceId } = await context.params;
    return apiRouteSuccess(await deleteEvidence(caseId, evidenceId));
  });
}
export function PATCH(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const { caseId, evidenceId } = await context.params;
    return apiRouteSuccess(await updateEvidenceContext(caseId, evidenceId, await request.json()));
  });
}
