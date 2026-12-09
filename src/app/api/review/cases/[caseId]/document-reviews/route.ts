import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readLimitedBody } from "@/lib/api/limited-body";
import { ApiError } from "@/lib/api/client";
import { requireDocumentAccess } from "@/features/preparation/server";
import { reviewInputSchema, reviewSchema } from "@/features/preparation/schemas";
type Context = { params: Promise<{ caseId: string }> };
export function POST(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request); await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    let body: unknown;
    try { body = JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 300_000))); }
    catch (error) { if (error instanceof ApiError) throw error; throw new ApiError("The review request could not be read.", 400); }
    const input = reviewInputSchema.parse(body);
    const review = reviewSchema.parse(await authenticatedRequest(`/review/cases/${id}/document-reviews`,
      { method: "POST", body: JSON.stringify(input) }, { persistRefresh: true }));
    return NextResponse.json(review, { headers: { "Cache-Control": "private, no-store" } });
  });
}
