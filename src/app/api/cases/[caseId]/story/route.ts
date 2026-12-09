import { NextResponse } from "next/server";
import { uuidSchema } from "@/lib/api/schemas";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { storySchema, storyUpdateSchema } from "@/features/story/schema";
type Context = { params: Promise<{ caseId: string }> };
async function forward(request: Request, context: Context, save = false) {
  const id = uuidSchema.parse((await context.params).caseId);
  let body: string | undefined;
  if (save) {
    requireSameOrigin(request);
    body = JSON.stringify(storyUpdateSchema.parse(await readInvitationBody(request, 150000)));
  }
  const data = await authenticatedRequest(`/cases/${id}/story`, { method: save ? "PUT" : "GET", body, cache: "no-store" }, { persistRefresh: true });
  return NextResponse.json(storySchema.parse(data), { headers: { "Cache-Control": "private, no-store" } });
}
export function GET(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function PUT(request: Request, context: Context) { return withApiRoute(() => forward(request, context, true)); }
