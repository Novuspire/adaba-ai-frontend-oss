import { z } from "zod";
import { describe, expect, it } from "vitest";

import { parseApiResponse } from "@/lib/api/validation";

describe("parseApiResponse", () => {
  it("sanitizes backend contract failures", () => {
    expect(() => parseApiResponse(
      z.object({ id: z.string().uuid() }),
      { id: "not-a-uuid", secret: "must not be returned" },
    )).toThrowError(expect.objectContaining({
      status: 502,
      message: "The service returned an unexpected response.",
    }));
  });
});
