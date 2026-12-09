import { type ZodType } from "zod";

import { ApiError } from "@/lib/api/client";

export function parseApiResponse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ApiError("The service returned an unexpected response.", 502);
  }

  return result.data;
}
