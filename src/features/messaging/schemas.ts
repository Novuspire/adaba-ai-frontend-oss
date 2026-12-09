import { z } from "zod";

import { assetSchema, dateTimeSchema, uuidSchema } from "@/lib/api/schemas";

export const userSummarySchema = z.object({
  id: uuidSchema,
  email: z.string().nullable(),
  display_name: z.string().optional(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
});

export const messageAttachmentSchema = z.object({
  id: uuidSchema,
  filename: z.string().nullable().optional(),
  mime_type: z.string().nullable().optional(),
  file_size: z.number().int().nullable().optional(),
  media_id: uuidSchema.nullable().optional(),
  media: assetSchema.nullable().optional(),
  date_added: dateTimeSchema,
});

export const messageSchema = z.object({
  id: uuidSchema,
  conversation_id: uuidSchema,
  sender_id: uuidSchema,
  sender: userSummarySchema.nullable().optional(),
  receiver_id: uuidSchema.nullable().optional(),
  receiver: userSummarySchema.nullable().optional(),
  content: z.string().nullable().optional(),
  is_read: z.boolean().optional().default(false),
  read_at: dateTimeSchema.nullable().optional(),
  attachments: z.array(messageAttachmentSchema).optional().default([]),
  date_added: dateTimeSchema,
});

export const messageListSchema = z.array(messageSchema);

export const conversationParticipantSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  user: userSummarySchema.nullable().optional(),
  last_read_at: dateTimeSchema.nullable().optional(),
  date_added: dateTimeSchema,
});

export const conversationSchema: z.ZodType<{
  id: string;
  title?: string | null;
  case_id?: string | null;
  created_by_id?: string | null;
  created_by?: z.infer<typeof userSummarySchema> | null;
  participants?: z.infer<typeof conversationParticipantSchema>[];
  last_message?: z.infer<typeof messageSchema> | null;
  unread_count?: number;
  date_added: string;
  last_updated: string;
}> = z.object({
  id: uuidSchema,
  title: z.string().nullable().optional(),
  case_id: uuidSchema.nullable().optional(),
  created_by_id: uuidSchema.nullable().optional(),
  created_by: userSummarySchema.nullable().optional(),
  participants: z.array(conversationParticipantSchema).optional().default([]),
  last_message: messageSchema.nullable().optional(),
  unread_count: z.number().int().optional().default(0),
  date_added: dateTimeSchema,
  last_updated: dateTimeSchema,
});

export const conversationListSchema = z.array(conversationSchema);

export const createConversationInputSchema = z.object({
  title: z.string().trim().max(255).nullable().optional(),
  case_id: uuidSchema.nullable().optional(),
  participant_ids: z.array(uuidSchema).default([]),
});

export const sendMessageInputSchema = z.object({
  content: z.string().trim().optional(),
  receiver_id: uuidSchema.optional(),
  files: z.array(z.instanceof(File)).optional(),
}).refine((value) => Boolean(value.content || value.files?.length), {
  message: "Add a message or an attachment.",
  path: ["content"],
});

export const markMessagesReadSchema = z.object({
  conversation_id: uuidSchema,
  marked_count: z.number().int(),
  read_at: dateTimeSchema,
});
