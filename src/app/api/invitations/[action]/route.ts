import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { rotateSessionRevision } from "@/lib/auth/session";
import {
  tokenInputSchema,
  acceptInputSchema,
  previewSchema,
  acceptedSchema,
} from "@/features/invitations/schemas";
export function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const action = z
      .enum(["preview", "accept"])
      .parse((await context.params).action);
    const body = await readInvitationBody(request, 8192);
    const input = (
      action === "preview" ? tokenInputSchema : acceptInputSchema
    ).parse(body);
    const init = { method: "POST", body: JSON.stringify(input) };
    const path = `/auth/invitations/${action}`;
    const signedIn = action === "accept" && (await getCurrentUser());
    const response =
      signedIn
        ? await authenticatedRequest(path, init, { persistRefresh: true })
        : await apiRequest(path, init);
    if (signedIn) await rotateSessionRevision();
    return NextResponse.json(
      (action === "preview" ? previewSchema : acceptedSchema).parse(response),
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
