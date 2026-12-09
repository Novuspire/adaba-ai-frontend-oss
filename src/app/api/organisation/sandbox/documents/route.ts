import { libraryUploadProxy } from "@/lib/ai/library-upload-proxy";
import { ApiError } from "@/lib/api/client";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { getCurrentUser } from "@/lib/auth/dal";
import { canAccessDashboard } from "@/lib/auth/routing";

export function GET(request: Request) { return libraryUploadProxy(request); }
export function POST(request: Request) { return libraryUploadProxy(request); }
export function DELETE(request: Request) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new ApiError("Please sign in to manage documents.", 401);
    if (!canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) throw new ApiError("Organization access is required.", 403);
    throw new ApiError("Open Knowledge Hub to remove a private library file.", 405);
  });
}
