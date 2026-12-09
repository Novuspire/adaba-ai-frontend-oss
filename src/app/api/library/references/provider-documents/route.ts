import { NextResponse } from "next/server";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { ApiError } from "@/lib/api/client";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";
import { readLimitedBody } from "@/lib/api/limited-body";
import { requireSameOrigin } from "@/lib/api/same-origin";

function proxy(request: Request) {
  return withApiRoute(async () => {
    if (request.method !== "GET") requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in to open the private library.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
      throw new ApiError("Organization staff can browse the private library files.", 403);
    }

    const incoming = new URL(request.url).searchParams;
    const query = new URLSearchParams();
    const parameter = request.method === "GET" ? "cursor" : "document_id";
    const value = incoming.get(parameter);
    if (value !== null) query.set(parameter, value);
    const body = request.method === "PATCH"
      ? new TextDecoder().decode(await readLimitedBody(request, 12000))
      : undefined;
    const data = await authenticatedRequest(
      `/library/references/provider-documents${query.size ? `?${query}` : ""}`,
      { method: request.method, body, timeoutMs: request.method === "DELETE" ? 28000 : 16000 },
      { persistRefresh: true },
    );
    const response = request.method === "DELETE"
      ? new NextResponse(null, { status: 204 })
      : apiRouteSuccess(data);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}

export const GET = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
