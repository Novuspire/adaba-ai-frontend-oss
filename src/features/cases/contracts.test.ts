import { describe, expect, it } from "vitest";

import { caseKeys } from "@/features/cases/keys";
import { createCaseInputSchema } from "@/features/cases/schemas";
import { selectCaseDashboardSummary } from "@/features/cases/selectors";
import type { Case } from "@/features/cases/types";

describe("case contracts", () => {
  it("keeps case identifiers in detail and sub-resource keys", () => {
    expect(caseKeys.detail("case-1")).toEqual(["cases", "detail", "case-1"]);
    expect(caseKeys.evidences("case-1")).toEqual([
      "cases",
      "detail",
      "case-1",
      "evidences",
    ]);
  });

  it("requires the backend's minimum case creation fields", () => {
    expect(createCaseInputSchema.safeParse({ platform: "WhatsApp" }).success).toBe(false);
  });

  it("derives dashboard totals from the case collection", () => {
    const cases = [
      { status: "draft", action_needed: true },
      { status: "submitted", action_needed: false },
    ] as Case[];
    expect(selectCaseDashboardSummary(cases)).toMatchObject({
      total: 2,
      actionNeeded: 1,
      byStatus: { draft: 1, submitted: 1 },
    });
  });
});
