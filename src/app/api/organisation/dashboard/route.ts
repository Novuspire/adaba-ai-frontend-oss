import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/client";
import { withApiRoute } from "@/lib/api/route";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { overviewSchema } from "@/features/organisation-overview/schemas";
export function GET() {
  return withApiRoute(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) throw new ApiError("Organization staff access is required.", 403);
    const overview = overviewSchema.safeParse(await authenticatedRequest("/review/organisation/dashboard", {}, { persistRefresh: true }));
    if (!overview.success) throw new ApiError("The case overview is temporarily unavailable.", 502);
    return NextResponse.json(overview.data, { headers: { "Cache-Control": "private, no-store" } });
  });
}
