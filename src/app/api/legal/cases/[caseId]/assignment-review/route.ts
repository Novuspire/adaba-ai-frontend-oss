import { NextResponse } from "next/server";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { ApiError } from "@/lib/api/client";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readLimitedBody } from "@/lib/api/limited-body";
import { uuidSchema } from "@/lib/api/schemas";
import { assignmentReviewInput } from "@/features/legal-workspace/schemas";
export function POST(request: Request, context: { params: Promise<{ caseId: string }> }) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    if (!canAccessDashboard(user, "lawyer", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) throw new ApiError("Lawyer access is required.", 403);
    const id = uuidSchema.parse((await context.params).caseId);
    let body: unknown;
    try { body = JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 1000))); }
    catch (error) { if (error instanceof ApiError) throw error; throw new ApiError("The review request could not be read.", 400); }
    const input = assignmentReviewInput.parse(body);
    return NextResponse.json(await authenticatedRequest(`/review/legal/cases/${id}/assignment-review`, { method: "POST", body: JSON.stringify(input) }, { persistRefresh: true }), { headers: { "Cache-Control": "private, no-store" } });
  });
}
