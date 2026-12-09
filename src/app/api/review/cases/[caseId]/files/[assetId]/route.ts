import { NextResponse } from "next/server";
import { authenticatedDownload } from "@/lib/auth/dal";
import { uuidSchema } from "@/lib/api/schemas";
import { withApiRoute } from "@/lib/api/route";
import { ApiError } from "@/lib/api/client";
export function GET(_request: Request, context: { params: Promise<{ caseId: string; assetId: string }> }) {
  return withApiRoute(async () => {
    const params = await context.params;
    const id = uuidSchema.parse(params.caseId), asset = uuidSchema.parse(params.assetId);
    const file = await authenticatedDownload(`/review/cases/${id}/files/${asset}`);
    if (file.bytes.byteLength > 25_000_000) throw new ApiError("This file is too large to download here.", 413);
    return new NextResponse(file.bytes, { headers: { "Content-Type": file.contentType ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="case-${id}-${asset}"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  });
}
