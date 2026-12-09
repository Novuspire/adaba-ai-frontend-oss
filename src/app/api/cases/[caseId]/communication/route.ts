import { forward, type Context } from "@/features/case-messaging/route";
import { withApiRoute } from "@/lib/api/route";
export function GET(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function POST(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
