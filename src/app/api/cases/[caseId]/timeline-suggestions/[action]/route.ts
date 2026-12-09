import { NextResponse } from "next/server";
import { z } from "zod";
import { uuidSchema } from "@/lib/api/schemas";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { suggestionPreviewInput, suggestionGenerateInput, suggestionPreview, suggestionResult } from "@/features/timeline/schema";
type Context = { params: Promise<{ caseId: string; action: string }> };
export function POST(request: Request, context: Context) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const params = await context.params;
    const id = uuidSchema.parse(params.caseId);
    const action = z.enum(["preview", "generate"]).parse(params.action);
    const body = await readInvitationBody(request, 15000);
    const payload = action === "preview" ? suggestionPreviewInput.parse(body) : suggestionGenerateInput.parse(body);
    const result = await authenticatedRequest(`/cases/${id}/timeline-suggestions${action === "preview" ? "/preview" : ""}`, {
      method: "POST", body: JSON.stringify(payload), timeoutMs: action === "generate" ? 65000 : 15000,
    }, { persistRefresh: true });
    return NextResponse.json((action === "preview" ? suggestionPreview : suggestionResult).parse(result), { headers: { "Cache-Control": "private, no-store" } });
  });
}
