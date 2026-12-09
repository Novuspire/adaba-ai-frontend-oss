import "server-only";
import { ApiError } from "@/lib/api/client";
import { getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
export async function requireInvitationStaff() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Sign in to manage invitations.", 401);
  if (
    !canAccessDashboard(
      user,
      "organisation",
      process.env.ADABA_DASHBOARD_OWNER_USER_ID,
    )
  )
    throw new ApiError("Only organization staff can manage invitations.", 403);
  return user;
}
