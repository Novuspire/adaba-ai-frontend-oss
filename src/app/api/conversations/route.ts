import { type NextRequest } from "next/server";

import { createConversation, listConversations } from "@/features/messaging/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function GET() {
  return withApiRoute(async () => apiRouteSuccess(await listConversations(true)));
}

export function POST(request: NextRequest) {
  return withApiRoute(async () => apiRouteSuccess(
    await createConversation(await request.json()),
    201,
  ));
}
