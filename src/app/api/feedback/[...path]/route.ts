import { feedbackProxy } from "@/features/feedback/proxy";
type Context = { params: Promise<{ path: string[] }> };
export async function GET(request: Request, context: Context) { return feedbackProxy(request, (await context.params).path); }
export async function POST(request: Request, context: Context) { return feedbackProxy(request, (await context.params).path); }
export async function PATCH(request: Request, context: Context) { return feedbackProxy(request, (await context.params).path); }
