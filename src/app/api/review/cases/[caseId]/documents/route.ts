import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireDocumentAccess } from "@/features/preparation/server";
import { workspaceSchema } from "@/features/preparation/schemas";
type Context = { params: Promise<{ caseId: string }> };
export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    const workspace = workspaceSchema.parse(await authenticatedRequest(`/review/cases/${id}/documents`, {}, { persistRefresh: true }));
    return NextResponse.json(workspace, { headers: { "Cache-Control": "private, no-store" } });
  });
}
