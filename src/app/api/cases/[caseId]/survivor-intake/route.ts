import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { uuidSchema } from "@/lib/api/schemas";
import { readInvitationBody } from "@/features/invitations/request";
import { intakeReceiptSchema, intakeUpdateSchema } from "@/features/intake/schema";
type Context = { params: Promise<{ caseId: string }> };
async function forward(request: Request, context: Context, save = false) {
  const id = uuidSchema.parse((await context.params).caseId);
  if (save) requireSameOrigin(request);
  const body = save ? JSON.stringify(intakeUpdateSchema.parse(await readInvitationBody(request, 60000))) : undefined;
  const data = await authenticatedRequest(`/cases/${id}/survivor-intake`, { method: save ? "PUT" : "GET", body, cache: "no-store" }, { persistRefresh: true });
  return NextResponse.json(intakeReceiptSchema.parse(data), { headers: { "Cache-Control": "private, no-store" } });
}
export function GET(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function PUT(request: Request, context: Context) { return withApiRoute(() => forward(request, context, true)); }
