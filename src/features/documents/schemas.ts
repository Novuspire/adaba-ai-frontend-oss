import { z } from "zod";

import { assetSchema, dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const documentTypeSchema = z.enum([
  "affidavit",
  "evidence_index",
  "court_filing",
  "court_notice",
]);

export const documentStatusSchema = z.enum([
  "available",
  "filed",
  "received",
  "superseded",
]);

export const caseDocumentSchema = z.object({
  id: uuidSchema,
  title: z.string().nullable().optional(),
  type: documentTypeSchema,
  status: documentStatusSchema,
  media_id: uuidSchema.nullable().optional(),
  media: assetSchema.nullable().optional(),
  date_added: dateTimeSchema,
});
