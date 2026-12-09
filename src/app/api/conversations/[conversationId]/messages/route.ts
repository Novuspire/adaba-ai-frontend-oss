import { type NextRequest } from "next/server";

import { listMessages, sendMessage } from "@/features/messaging/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ conversationId: string }> };

export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { conversationId } = await context.params;
    return apiRouteSuccess(await listMessages(conversationId, true));
  });
}

export function POST(request: NextRequest, context: Context) {
  return withApiRoute(async () => {
    const { conversationId } = await context.params;
    return apiRouteSuccess(await sendMessage(
      conversationId,
      await request.formData(),
    ), 201);
  });
}
