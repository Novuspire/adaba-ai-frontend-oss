import { NextResponse } from "next/server";
import { z } from "zod";

import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { uuidSchema } from "@/lib/api/schemas";
import { authenticatedRequest } from "@/lib/auth/dal";
import { readInvitationBody } from "@/features/invitations/request";

type Context = { params: Promise<{ caseId: string }> };

async function forward(request: Request, context: Context) {
  const id = uuidSchema.parse((await context.params).caseId);
  if (request.method !== "GET") requireSameOrigin(request);
  const body = request.method === "PUT"
    ? JSON.stringify(z.object({ confirmation_token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(await readInvitationBody(request, 1024)))
    : undefined;
  const data = await authenticatedRequest(`/cases/${id}/legal-name`, {
    method: request.method,
    body,
    cache: "no-store",
  }, { persistRefresh: true });
  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}

export function GET(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function PUT(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
export function DELETE(request: Request, context: Context) { return withApiRoute(() => forward(request, context)); }
