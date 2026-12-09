import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import {
  requireLawyerProfileAccess,
  loadLawyerProfile,
} from "@/features/lawyer-profile/server";
import {
  profileInputSchema,
  lawyerProfileSchema,
} from "@/features/lawyer-profile/schemas";
export function GET() {
  return withApiRoute(async () => {
    await requireLawyerProfileAccess();
    return NextResponse.json(await loadLawyerProfile(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  });
}
export function PUT(request: Request) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    await requireLawyerProfileAccess();
    const input = profileInputSchema.parse(
      await readInvitationBody(request, 8192),
    );
    return NextResponse.json(
      lawyerProfileSchema.parse(
        await authenticatedRequest(
          "/lawyer/profile",
          { method: "PUT", body: JSON.stringify(input) },
          { persistRefresh: true },
        ),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
