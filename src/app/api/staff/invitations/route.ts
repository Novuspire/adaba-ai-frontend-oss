import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { requireInvitationStaff } from "@/features/invitations/server";
import {
  inviteInputSchema,
  invitationSchema,
  invitationsSchema,
} from "@/features/invitations/schemas";
export function GET() {
  return withApiRoute(async () => {
    await requireInvitationStaff();
    return NextResponse.json(
      invitationsSchema.parse(await authenticatedRequest("/staff/invitations")),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  });
}
export function POST(request: Request) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    await requireInvitationStaff();
    const input = inviteInputSchema.parse(
      await readInvitationBody(request, 4096),
    );
    return NextResponse.json(
      invitationSchema.parse(
        await authenticatedRequest(
          "/staff/invitations",
          { method: "POST", body: JSON.stringify(input) },
          { persistRefresh: true },
        ),
      ),
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  });
}
