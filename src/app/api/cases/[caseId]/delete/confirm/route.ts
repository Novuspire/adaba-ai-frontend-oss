import { type NextRequest } from "next/server";

import { confirmCaseDeletion } from "@/features/cases/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ caseId: string }> };

export function POST(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await confirmCaseDeletion(caseId, await request.json()));
  });
}
