import { z } from "zod";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { authenticatedRequest } from "@/lib/auth/dal";
export function GET(request: Request) {
  return withApiRoute(async () => {
    const caseId = z.string().uuid().nullable().parse(new URL(request.url).searchParams.get("case_id"));
    const response = apiRouteSuccess(await authenticatedRequest("/transcriptions/recordings" + (caseId ? "?case_id=" + caseId : ""), { cache: "no-store" }));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}
