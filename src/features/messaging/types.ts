import { z } from "zod";

import type {
  conversationParticipantSchema,
  conversationSchema,
  createConversationInputSchema,
  markMessagesReadSchema,
  messageAttachmentSchema,
  messageSchema,
  sendMessageInputSchema,
  userSummarySchema,
} from "@/features/messaging/schemas";

export type UserSummary = z.infer<typeof userSummarySchema>;
export type MessageAttachment = z.infer<typeof messageAttachmentSchema>;
export type Message = z.infer<typeof messageSchema>;
export type ConversationParticipant = z.infer<typeof conversationParticipantSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type CreateConversationInput = z.infer<typeof createConversationInputSchema>;
export type SendMessageInput = z.infer<typeof sendMessageInputSchema>;
export type MarkMessagesReadResult = z.infer<typeof markMessagesReadSchema>;
