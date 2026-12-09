import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/client";
import { withApiRoute } from "@/lib/api/route";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { dashboardSchema } from "@/features/legal-workspace/schemas";
export function GET() {
  return withApiRoute(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    if (!canAccessDashboard(user, "lawyer", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) throw new ApiError("Lawyer access is required.", 403);
    const overview = dashboardSchema.safeParse(await authenticatedRequest("/review/legal/dashboard", {}, { persistRefresh: true }));
    if (!overview.success) throw new ApiError("The case overview is temporarily unavailable.", 502);
    return NextResponse.json(overview.data, { headers: { "Cache-Control": "private, no-store" } });
  });
}
