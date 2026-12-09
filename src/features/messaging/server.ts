import "server-only";

import { messageInputFromFormData, messageInputToFormData } from "@/features/messaging/form";
import {
  conversationListSchema,
  conversationSchema,
  createConversationInputSchema,
  markMessagesReadSchema,
  messageListSchema,
  messageSchema,
  sendMessageInputSchema,
} from "@/features/messaging/schemas";
import { uuidSchema } from "@/lib/api/schemas";
import { parseApiResponse } from "@/lib/api/validation";
import { authenticatedRequest } from "@/lib/auth/dal";

export async function listConversations(persistRefresh = false) {
  return parseApiResponse(conversationListSchema, await authenticatedRequest<unknown>(
    "/conversations",
    {},
    { persistRefresh },
  ));
}

export async function getConversation(conversationId: string, persistRefresh = false) {
  const id = uuidSchema.parse(conversationId);
  return parseApiResponse(conversationSchema, await authenticatedRequest<unknown>(
    `/conversations/${id}`,
    {},
    { persistRefresh },
  ));
}

export async function createConversation(input: unknown) {
  const payload = createConversationInputSchema.parse(input);
  return parseApiResponse(conversationSchema, await authenticatedRequest<unknown>(
    "/conversations",
    { method: "POST", body: JSON.stringify(payload) },
    { persistRefresh: true },
  ));
}

export async function listMessages(conversationId: string, persistRefresh = false) {
  const id = uuidSchema.parse(conversationId);
  return parseApiResponse(messageListSchema, await authenticatedRequest<unknown>(
    `/conversations/${id}/messages`,
    {},
    { persistRefresh },
  ));
}

export async function sendMessage(conversationId: string, formData: FormData) {
  const id = uuidSchema.parse(conversationId);
  const payload = sendMessageInputSchema.parse(messageInputFromFormData(formData));
  return parseApiResponse(messageSchema, await authenticatedRequest<unknown>(
    `/conversations/${id}/messages`,
    { method: "POST", body: messageInputToFormData(payload) },
    { persistRefresh: true },
  ));
}

export async function markMessagesRead(conversationId: string) {
  const id = uuidSchema.parse(conversationId);
  return parseApiResponse(markMessagesReadSchema, await authenticatedRequest<unknown>(
    `/conversations/${id}/messages/read`,
    { method: "POST" },
    { persistRefresh: true },
  ));
}
