import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { pendingReportTasks } from "@/features/timeline/tasks";
export function GET() {
  return withApiRoute(async () => NextResponse.json(pendingReportTasks.parse(
    await authenticatedRequest("/cases/tasks/pending", { cache: "no-store" }, { persistRefresh: true }),
  ), { headers: { "Cache-Control": "private, no-store" } }));
}
