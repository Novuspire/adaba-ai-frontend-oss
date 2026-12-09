import { expect, it } from "vitest";
import { chronologySchema } from "./schema";
it("accepts a saved timeline without optional editor drafts", () => {
  const saved = chronologySchema.parse({ editor_state: {}, version: 1, assessment_id: null, status: "survivor_confirmed", events: [], can_edit: true, newer_ai_draft: false, ordering_confidence: "uncertain", ordering_reason: "" });
  expect(saved.editor_state?.incident.description).toBe("");
  expect(saved.editor_state?.responses).toEqual({});
});
