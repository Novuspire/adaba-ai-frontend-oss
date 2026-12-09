import { z } from "zod";

import { assetSchema, dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const testimonySchema = z.object({
  id: uuidSchema,
  text: z.string().nullable().optional(),
  date: dateTimeSchema.nullable().optional(),
  platform: z.string().nullable().optional(),
  additional_context: z.record(z.string(), z.unknown()).nullable().optional(),
  media_id: uuidSchema.nullable().optional(),
  media: assetSchema.nullable().optional(),
  date_added: dateTimeSchema,
});

export const testimonyListSchema = z.array(testimonySchema);

const testimonyFieldsSchema = z.object({
  media: z.instanceof(File).optional(),
  platform: z.string().max(255).optional(),
  date: dateTimeSchema.optional(),
  text: z.string().optional(),
  additional_context: z.string().optional(),
});

export const createTestimonyInputSchema = testimonyFieldsSchema.refine(
  (value) => Object.keys(value).length > 0,
  { message: "Provide at least one testimony field." },
);

export const updateTestimonyInputSchema = testimonyFieldsSchema.refine(
  (value) => Object.keys(value).length > 0,
  { message: "Provide at least one testimony field." },
);

export const testimonyDeleteSchema = z.object({
  message: z.string(),
  testimony_id: uuidSchema,
  case_id: uuidSchema,
});
