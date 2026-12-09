import "server-only";
import { z } from "zod";
import { NextResponse } from "next/server";
import { authenticatedRequest, getCurrentUser } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { ApiError } from "@/lib/api/client";
import { dashboardSchema, preferenceSchema } from "./schemas";
export function workspaceProxy(request: Request, parts: string[]) {
  return withApiRoute(async () => {
    if (!await getCurrentUser()) throw new ApiError("Sign in to continue.", 401);
    const route = parts.join("/"); const method = request.method;
    const valid = (method === "GET" && ["search", "notifications", "preferences"].includes(route)) || (method === "POST" && route === "notifications/read") || (method === "PATCH" && route === "preferences");
    if (!valid) throw new ApiError("Dashboard tool was not found.", 404);
    const incoming = new URL(request.url).searchParams;
    const query = new URLSearchParams();
    if (route !== "preferences") query.set("dashboard", dashboardSchema.parse(incoming.get("dashboard")));
    if (route === "search") {
      query.set("q", z.string().trim().min(2).max(120).parse(incoming.get("q")));
      for (const [key, max, fallback] of [["offset", 10000, 0], ["limit", 50, 25]] as const) {
        query.set(key, String(z.coerce.number().int().min(key === "limit" ? 1 : 0).max(max).parse(incoming.get(key) ?? fallback)));
      }
    }
    const init: RequestInit = { method };
    if (method !== "GET") {
      requireSameOrigin(request);
      const reader = request.body?.getReader(); let raw = ""; let size = 0;
      if (reader) try { const decoder = new TextDecoder(); while (true) {
        const { done, value } = await reader.read(); if (done) break; size += value.length;
        if (size > 16000) { await reader.cancel(); throw new ApiError("Request is too large.", 413); }
        raw += decoder.decode(value, { stream: true });
      } raw += decoder.decode(); } finally { reader.releaseLock(); }
      let parsed: unknown;
      try { parsed = JSON.parse(raw); } catch { throw new ApiError("Request must contain valid JSON.", 400); }
      const payload = route === "preferences" ? preferenceSchema.strict().parse(parsed) : z.object({ ids: z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(100).optional(), all: z.boolean().optional() }).strict().parse(parsed);
      init.body = JSON.stringify(payload);
    }
    const result = await authenticatedRequest(`/workspace/${route}${query.size ? `?${query}` : ""}`, init, { persistRefresh: true });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  }).then(response => { response.headers.set("Cache-Control", "private, no-store"); return response; });
}
