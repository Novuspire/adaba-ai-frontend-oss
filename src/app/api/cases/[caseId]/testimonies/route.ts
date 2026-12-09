import { type NextRequest } from "next/server";

import { createTestimony, listTestimonies } from "@/features/testimony/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ caseId: string }> };

export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await listTestimonies(caseId, true));
  });
}

export function POST(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    const { caseId } = await context.params;
    return apiRouteSuccess(await createTestimony(caseId, await request.formData()), 201);
  });
}
