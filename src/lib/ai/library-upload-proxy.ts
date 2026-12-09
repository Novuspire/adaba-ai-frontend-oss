import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api/client";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readLimitedBody } from "@/lib/api/limited-body";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { referenceDetailsSchema } from "@/features/library/schema";

const reservation = z.object({ request_id: z.uuid(), filename: z.string().min(1).max(150),
  size_bytes: z.number().int().min(1).max(50 * 1024 * 1024), sha256: z.string().regex(/^[0-9a-f]{64}$/),
  details: referenceDetailsSchema.optional(), replaces_id: z.uuid().optional() }).strict();

export function libraryUploadProxy(request: Request, id?: string, complete = false) {
  return withApiRoute(async () => {
    if (request.method !== "GET") requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in to manage documents.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
      throw new ApiError("Organization access is required to manage documents.", 403);
    }
    if (id) z.uuid().parse(id);
    let body: string | undefined;
    if (request.method === "POST" && !complete) {
      if (!request.headers.get("content-type")?.includes("application/json")) throw new ApiError("Refresh this page to use the updated document uploader.", 415);
      const bytes = await readLimitedBody(request, 12000);
      let parsed: unknown;
      try { parsed = JSON.parse(new TextDecoder().decode(bytes)); }
      catch { throw new ApiError("Upload details could not be read.", 400); }
      body = JSON.stringify(reservation.parse(parsed));
    }
    const result = await authenticatedRequest(`/library/uploads${id ? `/${id}` : ""}${complete ? "/complete" : ""}`,
      { method: request.method, ...(body ? { body, headers: { "Content-Type": "application/json" } } : {}) }, { persistRefresh: true });
    const response = apiRouteSuccess(result, request.method === "GET" ? 200 : complete ? 202 : 201);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}
