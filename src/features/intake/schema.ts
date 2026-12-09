import { z } from "zod";

export const intakeAnswerSchema = z.enum(["not_asked", "yes", "no", "unsure", "declined"]);
const shortText = z.string().trim().max(500).regex(/^[^\0]*$/).default("");
const longText = z.string().trim().max(1500).regex(/^[^\0]*$/).default("");
export const intakeSchema = z.object({
  safe_to_contact: intakeAnswerSchema.default("not_asked"),
  contact_channel: z.enum(["in_app", "email"]).default("in_app"),
  contact_window: shortText,
  immediate_concern: intakeAnswerSchema.default("not_asked"),
  safety_details: longText,
  preferred_name: z.string().trim().max(120).regex(/^[^\0]*$/).default(""),
  confidentiality: shortText,
  harm_location: shortText,
  impact: longText,
  desired_outcome: longText,
  support_requested: intakeAnswerSchema.default("not_asked"),
  support_details: shortText,
}).strict();
export const intakeReceiptSchema = z.object({
  intake: intakeSchema, version: z.number().int().nonnegative(),
  can_edit: z.boolean(), safety_review_requested: z.boolean(),
});
export const intakeUpdateSchema = z.object({
  expected_version: z.number().int().nonnegative(), intake: intakeSchema,
}).strict();
export type SurvivorIntake = z.infer<typeof intakeSchema>;
export type IntakeReceipt = z.infer<typeof intakeReceiptSchema>;
export const emptyIntake = (): SurvivorIntake => intakeSchema.parse({});
