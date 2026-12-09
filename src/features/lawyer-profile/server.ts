import "server-only";
import { cache } from "react";
import { ApiError } from "@/lib/api/client";
import { getCurrentUser, authenticatedRequest } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { lawyerProfileSchema } from "./schemas";
export async function requireLawyerProfileAccess() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Sign in to view your profile.", 401);
  if (
    !canAccessDashboard(
      user,
      "lawyer",
      process.env.ADABA_DASHBOARD_OWNER_USER_ID,
    )
  )
    throw new ApiError("Only lawyers can update this profile.", 403);
  return user;
}
export const loadLawyerProfile = cache(async () => {
  return lawyerProfileSchema.parse(
    await authenticatedRequest("/lawyer/profile"),
  );
});
