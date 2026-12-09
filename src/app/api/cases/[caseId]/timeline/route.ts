import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { chronologySchema, chronologyUpdate } from "@/features/timeline/schema";
type Context = { params: Promise<{ caseId: string }> };
async function forward(request: Request, context: Context, save = false) {
  const caseId = z.string().uuid().parse((await context.params).caseId);
  let body: string | undefined;
  if (save) {
    requireSameOrigin(request);
    body = JSON.stringify(chronologyUpdate.parse(await readInvitationBody(request, 500000)));
  }
  return NextResponse.json(chronologySchema.parse(await authenticatedRequest(`/cases/${caseId}/timeline`,
    { method: save ? "PUT" : "GET", body, cache: "no-store" }, { persistRefresh: true })),
    { headers: { "Cache-Control": "private, no-store" } });
}
export function GET(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function PUT(request: Request, context: Context) { return withApiRoute(() => forward(request, context, true)); }
