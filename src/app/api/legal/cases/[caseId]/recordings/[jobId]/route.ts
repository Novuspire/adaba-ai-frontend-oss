import { NextResponse } from "next/server";
import { authenticatedDownload } from "@/lib/auth/dal";
import { uuidSchema } from "@/lib/api/schemas";
import { withApiRoute } from "@/lib/api/route";
import { ApiError } from "@/lib/api/client";

export function GET(_request: Request, context: { params: Promise<{ caseId: string; jobId: string }> }) {
  return withApiRoute(async () => {
    const params = await context.params;
    const caseId = uuidSchema.parse(params.caseId), jobId = uuidSchema.parse(params.jobId);
    const file = await authenticatedDownload(`/legal/cases/${caseId}/recordings/${jobId}/audio`);
    if (file.bytes.byteLength > 4 * 1024 * 1024) throw new ApiError("This recording section is too large to load here.", 413);
    return new NextResponse(file.bytes, { headers: { "Content-Type": "audio/wav",
      "Content-Disposition": `attachment; filename="recording-${jobId}.wav"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  });
}
