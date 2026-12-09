import { revokeSession } from "@/lib/auth/service";
import { clearAuthSession, getSessionTokens } from "@/lib/auth/session";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";

export function POST() {
  return withApiRoute(async () => {
    const { refreshToken } = await getSessionTokens();

    if (refreshToken) {
      try {
        await revokeSession(refreshToken);
      } catch {
        // Signing out locally must still succeed if revocation is unavailable.
      }
    }

    await clearAuthSession();

    return apiRouteSuccess({ message: "You have been signed out." });
  });
}
