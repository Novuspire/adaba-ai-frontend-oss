import { type NextRequest } from "next/server";

import { createEvidence, listEvidence } from "@/features/evidence/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ caseId: string }> };

export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await listEvidence(caseId, true));
  });
}

export function POST(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await createEvidence(caseId, await request.formData()), 201);
  });
}
