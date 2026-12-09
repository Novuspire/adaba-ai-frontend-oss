import { z } from "zod";
import { NextResponse } from "next/server";
import { withApiRoute } from "@/lib/api/route";
import { authenticatedDownload } from "@/lib/auth/dal";
export function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withApiRoute(async () => {
    const id = z.string().uuid().parse((await context.params).id);
    const file = await authenticatedDownload(`/transcriptions/${id}/audio`);
    return new NextResponse(file.bytes, { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  });
}
