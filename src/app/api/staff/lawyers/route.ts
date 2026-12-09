import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireInvitationStaff } from "@/features/invitations/server";
import { lawyerMembersSchema } from "@/features/lawyer-profile/schemas";
export function GET() {
  return withApiRoute(async () => {
    await requireInvitationStaff();
    return NextResponse.json(
      lawyerMembersSchema.parse(await authenticatedRequest("/staff/lawyers")),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  });
}
