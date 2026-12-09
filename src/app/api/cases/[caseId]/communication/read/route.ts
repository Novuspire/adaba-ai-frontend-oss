import { forward, type Context } from "@/features/case-messaging/route";
import { withApiRoute } from "@/lib/api/route";
export function POST(request: Request, context: Context) { return withApiRoute(() => forward(request, context, true)); }
