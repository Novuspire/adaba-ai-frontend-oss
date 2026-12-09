import { z } from "zod";

import { assetSchema, dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const evidenceVariantSchema = z.enum([
  "link",
  "image",
  "document",
  "audio",
  "video",
]);

export const evidenceStatusSchema = z.enum([
  "under_review",
  "needs_context",
  "accepted",
]);

export const evidenceSchema = z.object({
  id: uuidSchema,
  case_id: uuidSchema,
  context: z.string().nullable().optional(),
  variant: evidenceVariantSchema,
  link: z.string().nullable().optional(),
  status: evidenceStatusSchema,
  media_id: uuidSchema.nullable().optional(),
  media: assetSchema.nullable().optional(),
  date_added: dateTimeSchema,
});

export const evidenceListSchema = z.array(evidenceSchema);
export const draftEvidenceContextSchema = z.object({ context: z.string().max(1000), expected_context: z.string().max(1000) }).strict();

export const createEvidenceInputSchema = z.object({
  client_id: uuidSchema.optional(),
  file: z.instanceof(File).optional(),
  link: z.string().url().optional(),
  context: z.string().max(1000).optional(),
  variant: evidenceVariantSchema.optional(),
}).refine((value) => Boolean(value.file || value.link), {
  message: "Add a file or a valid link.",
  path: ["file"],
});

export const evidenceDeleteSchema = z.object({
  message: z.string(),
  evidence_id: uuidSchema,
  case_id: uuidSchema,
});
