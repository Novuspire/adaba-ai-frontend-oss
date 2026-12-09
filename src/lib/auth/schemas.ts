import { z } from "zod";

import { dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const authUserSchema = z.object({
  id: uuidSchema,
  email: z.string().email(),
  first_name: z.string().nullable().optional().default(null),
  last_name: z.string().nullable().optional().default(null),
  survivor_alias: z.string().nullable().optional(),
  date_added: dateTimeSchema,
  last_updated: dateTimeSchema,
  role: z.string().nullable().optional(),
});

export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  token_type: z.string().default("bearer"),
  user: authUserSchema,
});

export const tokenRefreshResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().default("bearer"),
});

export const authMessageResponseSchema = z.object({ message: z.string() });
