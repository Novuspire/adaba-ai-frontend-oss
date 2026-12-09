import { type NextRequest } from "next/server";

import {
  deleteTestimony,
  getTestimony,
  updateTestimony,
} from "@/features/testimony/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ caseId: string; testimonyId: string }> };

export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId, testimonyId } = await context.params;
    return apiRouteSuccess(await getTestimony(caseId, testimonyId, true));
  });
}

export function PATCH(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    const { caseId, testimonyId } = await context.params;
    return apiRouteSuccess(await updateTestimony(
      caseId,
      testimonyId,
      await request.formData(),
    ));
  });
}

export function DELETE(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { caseId, testimonyId } = await context.params;
    return apiRouteSuccess(await deleteTestimony(caseId, testimonyId));
  });
}
