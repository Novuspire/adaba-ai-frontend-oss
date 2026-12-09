import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { requireDocumentAccess } from "@/features/preparation/server";
const change = z.object({ request_id: z.uuid(), action: z.enum(["start_review", "request_information", "clear_attention", "mark_court_ready", "close", "reopen", "return_to_review"]), expected_updated_at: z.string().datetime({ offset: true }), note: z.string().trim().min(5).max(2000), documents_reviewed: z.boolean() }).strict();
type Context = { params: Promise<{ caseId: string }> };
export function GET(_request: Request, context: Context) {
  return withApiRoute(async () => {
    await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    return NextResponse.json(await authenticatedRequest(`/review/cases/${id}/progress`, {}, { persistRefresh: true }), { headers: { "Cache-Control": "private, no-store" } });
  });
}
export function POST(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request); await requireDocumentAccess();
    const id = uuidSchema.parse((await context.params).caseId);
    const body = change.parse(await request.json());
    return NextResponse.json(await authenticatedRequest(`/review/cases/${id}/progress`, { method: "POST", body: JSON.stringify(body) }, { persistRefresh: true }), { headers: { "Cache-Control": "private, no-store" } });
  });
}
