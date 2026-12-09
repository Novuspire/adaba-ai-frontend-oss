import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedDownload } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { ApiError } from "@/lib/api/client";
import { requireDocumentAccess } from "@/features/preparation/server";
import { documentTypeSchema } from "@/features/preparation/schemas";
type Context = { params: Promise<{ caseId: string; documentType: string }> };
export const runtime = "nodejs";
export function GET(request: Request, context: Context) {
  return withApiRoute(async () => {
    await requireDocumentAccess();
    const params = await context.params;
    const id = uuidSchema.parse(params.caseId), kind = documentTypeSchema.parse(params.documentType);
    const query = new URL(request.url).searchParams;
    const format = z.enum(["docx", "pdf"]).parse(query.get("format"));
    const assessment = uuidSchema.parse(query.get("assessment_id"));
    const review = query.get("review_id");
    const upstream = new URLSearchParams({ format, assessment_id: assessment });
    if (review) upstream.set("review_id", uuidSchema.parse(review));
    const download = await authenticatedDownload(`/review/cases/${id}/documents/${kind}/download?${upstream}`);
    const expected = format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (download.contentType !== expected || download.bytes.byteLength > 5_000_000) throw new ApiError("The download could not be verified.", 502);
    return new NextResponse(download.bytes, { headers: { "Content-Type": expected,
      "Content-Disposition": `attachment; filename="case-${id}-${kind}.${format}"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  });
}
