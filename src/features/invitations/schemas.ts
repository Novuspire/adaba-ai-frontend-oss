import { z } from "zod";
export const invitationSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  role: z.enum(["organisation", "lawyer"]),
  status: z.enum(["pending", "accepted", "revoked", "expired"]),
  expires_at: z.string(),
  last_sent_at: z.string(),
});
export const invitationsSchema = z.array(invitationSchema);
export type Invitation = z.infer<typeof invitationSchema>;
export const inviteInputSchema = z
  .object({ email: z.email(), role: z.enum(["organisation", "lawyer"]) })
  .strict();
export const tokenInputSchema = z
  .object({ token: z.string().min(32).max(128) })
  .strict();
export const acceptInputSchema = tokenInputSchema
  .extend({
    first_name: z.string().max(100).optional(),
    last_name: z.string().max(100).optional(),
    password: z.string().min(10).max(72).optional(),
  })
  .strict();
export const previewSchema = z.object({
  role: z.enum(["organisation", "lawyer"]),
  email_hint: z.string(),
  existing_account: z.boolean(),
  expires_at: z.string(),
});
export const acceptedSchema = z.object({
  message: z.string(),
  role: z.enum(["organisation", "lawyer"]),
  user_created: z.boolean(),
});
