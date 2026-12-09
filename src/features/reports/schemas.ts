import { z } from "zod";
import { intakeSchema } from "@/features/intake/schema";
export const reportDraftSchema = z.object({
  testimony: z.string().trim().min(1, "Tell us what happened.").max(30000),
  happened_at: z.iso.date().nullable(),
  platforms: z.array(z.string().trim().min(1).max(255)).max(20),
  involved_people: z.string().max(3000),
  is_recurring: z.enum(["yes", "no", "unsure", ""]),
  share_with_lawyer: z.boolean(),
  recording_ids: z.array(z.string().uuid()).max(50).optional(),
  story_confirmed: z.boolean().optional(),
  expected_story_version: z.number().int().nonnegative().optional(),
  intake_context: intakeSchema.optional(),
  expected_intake_version: z.number().int().nonnegative().optional(),
}).strict().refine(value => !value.intake_context || value.expected_intake_version !== undefined, {
  message: "Provide the current intake version when saving preferences.", path: ["expected_intake_version"],
});
export type ReportDraftInput = z.infer<typeof reportDraftSchema>;
