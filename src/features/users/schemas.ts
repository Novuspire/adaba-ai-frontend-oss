import { z } from "zod";

import { dateTimeSchema, uuidSchema } from "@/lib/api/schemas";
import { survivorAliasSchema } from "@/features/auth/form-schemas";

export const userSchema = z.object({
  id: uuidSchema,
  email: z.string().email(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  survivor_alias: z.string().nullable().optional(),
  date_added: dateTimeSchema,
  last_updated: dateTimeSchema,
  role: z.string().nullable().optional(),
});

export const updateUserInputSchema = z.object({
  first_name: z.string().trim().min(1).max(255).nullable().optional(),
  last_name: z.string().trim().min(1).max(255).nullable().optional(),
  survivor_alias: survivorAliasSchema.transform(value => value || null).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one profile field.",
});

export const deleteAccountInputSchema = z.object({
  otp: z.string().trim().min(4).max(10),
});

export const deleteAccountInitiationSchema = z.object({
  message: z.string(),
  expires_in_minutes: z.number().int(),
  target_email: z.string(),
});

export const deleteAccountConfirmationSchema = z.object({
  message: z.string(),
  deleted_email: z.string(),
});
