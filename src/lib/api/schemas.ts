import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const dateTimeSchema = z.string().datetime({ offset: true });

export const assetSchema = z.object({
  id: uuidSchema,
  original_filename: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().nullable().optional(),
  url: z.string().nullable().optional(),
  is_public: z.boolean().optional().default(false),
  date_added: dateTimeSchema,
});

export const messageSchema = z.object({ message: z.string() });
