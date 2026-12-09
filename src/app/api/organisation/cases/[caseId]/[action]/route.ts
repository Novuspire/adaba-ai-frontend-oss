import { NextResponse } from "next/server";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { ApiError } from "@/lib/api/client";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readLimitedBody } from "@/lib/api/limited-body";
import { uuidSchema } from "@/lib/api/schemas";
import { assignmentInput, intakeInput, contextInput, optionsSchema } from "@/features/organisation-cases/schemas";
type Context = { params: Promise<{ caseId: string; action: string }> };
async function change(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) throw new ApiError("Organization staff access is required.", 403);
    const params = await context.params, id = uuidSchema.parse(params.caseId);
    let body: unknown;
    try { body = JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 12_000))); }
    catch (error) { if (error instanceof ApiError) throw error; throw new ApiError("The request could not be read.", 400); }
    let path: string, method: string, payload: unknown;
    if (params.action === "opened" && request.method === "POST") {
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length) throw new ApiError("This action takes no fields.", 422);
      payload = {}; path = `/review/organisation/cases/${id}/opened`; method = "POST";
    } else if (params.action === "assignment" && request.method === "PUT") {
      payload = assignmentInput.parse(body); path = `/review/cases/${id}/assignment`; method = "PUT";
    } else if (params.action === "intake" && request.method === "PATCH") {
      payload = intakeInput.parse(body); path = `/review/organisation/cases/${id}/intake`; method = "PATCH";
    } else if (params.action === "context" && request.method === "PUT") {
      const input = contextInput.parse(body);
      const options = optionsSchema.parse(await authenticatedRequest("/review/organisation/options"));
      if (input.jurisdiction && !options.jurisdictions.includes(input.jurisdiction)) throw new ApiError("Choose a configured jurisdiction.", 422);
      payload = { library_id: options.library_id, library_version: options.library_version,
        jurisdictions: input.jurisdiction ? [input.jurisdiction] : [], jurisdiction_status: input.jurisdiction ? "confirmed" : "needs_clarification",
        report_language: input.report_language, output_language: input.output_language };
      path = `/review/cases/${id}/assessment-context`; method = "PUT";
    } else throw new ApiError("This case action is not available.", 404);
    const result = await authenticatedRequest(path, { method, body: JSON.stringify(payload) }, { persistRefresh: true });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  });
}
export const PUT = change;
export const PATCH = change;
export const POST = change;
