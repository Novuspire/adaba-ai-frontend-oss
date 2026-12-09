import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedDownload, authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { ApiError } from "@/lib/api/client";
const uuid = z.uuid();
export async function boundedBody(request: Request, max: number) {
  if (Number(request.headers.get("content-length") || 0) > max) throw new ApiError("Feedback attachments are too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError("Feedback is required.", 422);
  const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; total += value.length;
      if (total > max) { await reader.cancel(); throw new ApiError("Feedback attachments are too large.", 413); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}
export function feedbackProxy(request: Request, parts: string[] = []) {
  return withApiRoute(async () => {
    if (!await getCurrentUser()) throw new ApiError("Sign in to use feedback.", 401);
    const method = request.method;
    let screenshot = false;
    if (parts.length === 1 && ["capabilities", "assignees"].includes(parts[0])) {
      if (method !== "GET") throw new ApiError("Method not allowed.", 405);
    } else if (parts.length) {
      uuid.parse(parts[0]);
      if (parts.length === 2 && parts[1] === "replies" && method === "POST") { /* reply */ }
      else if (parts.length === 3 && parts[1] === "screenshots" && method === "GET") { uuid.parse(parts[2]); screenshot = true; }
      else if (parts.length !== 1 || !["GET", "PATCH"].includes(method)) throw new ApiError("Feedback route not found.", 404);
    } else if (!["GET", "POST"].includes(method)) throw new ApiError("Method not allowed.", 405);
    const query = new URLSearchParams();
    const incoming = new URL(request.url).searchParams;
    for (const key of ["scope", "status", "category", "dashboard", "offset", "limit", "ticket_id"]) {
      const value = incoming.get(key); if (value !== null) query.set(key, value);
    }
    const path = `/feedback${parts.length ? `/${parts.join("/")}` : ""}${query.size ? `?${query}` : ""}`;
    const headers = { "Cache-Control": "private, no-store" };
    if (screenshot) {
      const result = await authenticatedDownload(path);
      return new NextResponse(result.bytes, { headers: { ...headers, "Content-Type": "image/png", "Content-Disposition": 'inline; filename="screenshot.png"', "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" } });
    }
    const init: RequestInit = { method };
    if (method !== "GET") {
      requireSameOrigin(request);
      const creating = parts.length === 0;
      const raw = await boundedBody(request, creating ? 4 * 1024 * 1024 + 64 * 1024 : 32 * 1024);
      if (creating) {
        const type = request.headers.get("content-type") || "";
        if (!type.startsWith("multipart/form-data;")) throw new ApiError("Use the feedback form to attach screenshots.", 415);
        const parsed = await new Response(new Uint8Array(raw), { headers: { "Content-Type": type } }).formData();
        const metadata = parsed.get("metadata");
        if (typeof metadata !== "string" || metadata.length > 10000) throw new ApiError("Feedback details are invalid.", 422);
        const upstream = new FormData(); upstream.set("metadata", metadata);
        const files = parsed.getAll("screenshots");
        if (files.length > 3) throw new ApiError("Attach up to three screenshots.", 422);
        for (const file of files) {
          if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) throw new ApiError("Each screenshot must be up to 2 MB.", 413);
          upstream.append("screenshots", file, file.name);
        }
        init.body = upstream;
      } else { init.body = raw.toString("utf8"); init.headers = { "Content-Type": "application/json" }; }
    }
    const result = await authenticatedRequest(path, init, { persistRefresh: true });
    return NextResponse.json(result, { status: method === "POST" ? 201 : 200, headers });
  }).then(response => { response.headers.set("Cache-Control", "private, no-store"); return response; });
}
