import { workspaceProxy } from "@/features/workspace/proxy";
type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context) { return workspaceProxy(request, (await context.params).path); }
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
