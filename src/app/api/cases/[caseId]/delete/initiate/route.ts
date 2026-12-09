import { initiateCaseDeletion } from "@/features/cases/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ caseId: string }> };

export function POST(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await initiateCaseDeletion(caseId));
  });
}
