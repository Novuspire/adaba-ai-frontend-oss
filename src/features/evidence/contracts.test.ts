import { describe, expect, it } from "vitest";

import { createEvidenceInputSchema } from "@/features/evidence/schemas";

describe("evidence contracts", () => {
  it("requires a file or link", () => {
    expect(createEvidenceInputSchema.safeParse({ context: "Context only" }).success).toBe(false);
    expect(createEvidenceInputSchema.safeParse({ link: "https://example.com/evidence" }).success).toBe(true);
  });
});
