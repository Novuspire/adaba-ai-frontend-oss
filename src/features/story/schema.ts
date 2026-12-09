import { z } from "zod";
export const storySchema = z.object({
  version: z.number().int().nonnegative(), can_edit: z.boolean(), current_text: z.string(),
  pending_text: z.string().nullable(), confirmed: z.boolean(),
  history: z.array(z.object({ version: z.number().int(), text: z.string(), kind: z.string(), confirmed: z.boolean(), saved_at: z.string() })),
});
export const storyUpdateSchema = z.object({ expected_version: z.number().int().nonnegative(), text: z.string().trim().min(1).max(30000), kind: z.enum(["addition", "correction"]), confirm: z.boolean() }).strict();
