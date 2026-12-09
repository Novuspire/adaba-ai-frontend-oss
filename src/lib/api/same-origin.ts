import { ApiError } from "@/lib/api/client";

export function requireSameOrigin(request: Request) {
  const expected = process.env.ADABA_FRONTEND_ORIGIN?.trim() || new URL(request.url).origin;
  if (request.headers.get("origin") !== expected) {
    throw new ApiError("Request origin is not allowed.", 403);
  }
}
