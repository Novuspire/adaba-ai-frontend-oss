import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/client";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readLimitedBody } from "@/lib/api/limited-body";
import { uuidSchema } from "@/lib/api/schemas";
import { messageInput, receiptInput } from "./schemas";
export type Context = { params: Promise<{ caseId: string }> };
export async function forward(request: Request, context: Context, read = false) {
  const id = uuidSchema.parse((await context.params).caseId);
  let suffix = "", body: string | undefined;
  if (request.method === "POST") {
    requireSameOrigin(request);
    let value: unknown;
    try { value = JSON.parse(new TextDecoder().decode(await readLimitedBody(request, 20000))); }
    catch (error) { if (error instanceof ApiError) throw error; throw new ApiError("The message could not be read.", 400); }
    body = JSON.stringify((read ? receiptInput : messageInput).parse(value));
    if (read) suffix = "/read";
  } else {
    const before = new URL(request.url).searchParams.get("before");
    if (before) suffix = `?before=${uuidSchema.parse(before)}`;
  }
  return NextResponse.json(await authenticatedRequest(`/cases/${id}/communication${suffix}`, { method: request.method, ...(body ? { body } : {}) }, { persistRefresh: true }), { status: request.method === "POST" && !read ? 201 : 200, headers: { "Cache-Control": "private, no-store" } });
}
