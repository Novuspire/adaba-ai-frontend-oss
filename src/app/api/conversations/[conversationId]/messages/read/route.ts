import { markMessagesRead } from "@/features/messaging/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

type Context = { params: Promise<{ conversationId: string }> };

export function POST(_request: Request, context: Context) {
  return withApiRoute(async () => {
    const { conversationId } = await context.params;
    return apiRouteSuccess(await markMessagesRead(conversationId));
  });
}
