import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { requireInvitationStaff } from "@/features/invitations/server";
import { invitationSchema } from "@/features/invitations/schemas";
export function POST(
  request: Request,
  context: { params: Promise<{ inviteId: string; action: string }> },
) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    await requireInvitationStaff();
    const params = z
      .object({ inviteId: z.uuid(), action: z.enum(["resend", "revoke"]) })
      .parse(await context.params);
    return NextResponse.json(
      invitationSchema.parse(
        await authenticatedRequest(
          `/staff/invitations/${params.inviteId}/${params.action}`,
          { method: "POST" },
          { persistRefresh: true },
        ),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
