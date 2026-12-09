import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { requireDocumentAccess } from "@/features/preparation/server";
type Context = { params: Promise<{ caseId: string }> };
export function POST(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request); await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    const response = await authenticatedRequest(`/review/cases/${id}/triage`, { method: "POST" }, { persistRefresh: true });
    return NextResponse.json(response, { headers: { "Cache-Control": "private, no-store" } });
  });
}
