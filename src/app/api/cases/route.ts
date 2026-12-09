import { type NextRequest } from "next/server";

import { createCase, listCases } from "@/features/cases/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function GET() {
  return withApiRoute(async () => apiRouteSuccess(await listCases(true)));
}

export function POST(request: NextRequest) {
  return withApiRoute(async () => apiRouteSuccess(
    await createCase(await request.formData()),
    201,
  ));
}
