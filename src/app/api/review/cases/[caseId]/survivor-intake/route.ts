import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireDocumentAccess } from "@/features/preparation/server";
import { intakeReceiptSchema } from "@/features/intake/schema";
export function GET(_request: Request, context: { params: Promise<{ caseId: string }> }) {
  return withApiRoute(async () => {
    await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    const data = await authenticatedRequest(`/review/cases/${id}/survivor-intake`, { cache: "no-store" }, { persistRefresh: true });
    return NextResponse.json(intakeReceiptSchema.parse(data), { headers: { "Cache-Control": "private, no-store" } });
  });
}
