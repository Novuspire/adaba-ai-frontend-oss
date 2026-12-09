import { requireSameOrigin } from "@/lib/api/same-origin";
import { ApiError } from "@/lib/api/client";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { authenticatedRequest } from "@/lib/auth/dal";
export function POST(request: Request) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) { await reader.cancel(); throw new ApiError("Please record up to two minutes at a time.", 413); }
        chunks.push(value);
      }
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const caseId = new URL(request.url).searchParams.get("case_id");
    const query = new URLSearchParams();
    for (const key of ["recording_id", "chunk_index"]) query.set(key, new URL(request.url).searchParams.get(key) ?? "");
    if (caseId) query.set("case_id", caseId);
    const path = "/transcriptions?" + query;
    const data = await authenticatedRequest(path, { method: "POST", body: bytes, headers: { "Content-Type": "audio/wav" }, timeoutMs: 60000 }, { persistRefresh: true });
    const response = apiRouteSuccess(data);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  });
}
