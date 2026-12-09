import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
export function GET(_request: Request, context: { params: Promise<{ caseId: string }> }) {
  return withApiRoute(async () => {
    const id = z.uuid().parse((await context.params).caseId);
    return NextResponse.json(await authenticatedRequest(`/cases/${id}/survivor-workspace`, { cache: "no-store" }, { persistRefresh: true }), { headers: { "Cache-Control": "private, no-store" } });
  });
}
