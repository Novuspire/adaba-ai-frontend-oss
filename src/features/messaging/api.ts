import { messageInputToFormData } from "@/features/messaging/form";
import {
  conversationListSchema,
  conversationSchema,
  createConversationInputSchema,
  markMessagesReadSchema,
  messageListSchema,
  messageSchema,
  sendMessageInputSchema,
} from "@/features/messaging/schemas";
import type { CreateConversationInput, SendMessageInput } from "@/features/messaging/types";
import { browserApiRequest } from "@/lib/api/browser";

export async function fetchConversations(signal?: AbortSignal) {
  return conversationListSchema.parse(await browserApiRequest("/api/conversations", { signal }));
}

export async function fetchConversation(id: string, signal?: AbortSignal) {
  return conversationSchema.parse(await browserApiRequest(`/api/conversations/${id}`, { signal }));
}

export async function postConversation(input: CreateConversationInput) {
  const payload = createConversationInputSchema.parse(input);
  return conversationSchema.parse(await browserApiRequest("/api/conversations", {
    method: "POST",
    body: JSON.stringify(payload),
  }));
}

export async function fetchMessages(id: string, signal?: AbortSignal) {
  return messageListSchema.parse(await browserApiRequest(
    `/api/conversations/${id}/messages`,
    { signal },
  ));
}

export async function postMessage(id: string, input: SendMessageInput) {
  const payload = sendMessageInputSchema.parse(input);
  return messageSchema.parse(await browserApiRequest(
    `/api/conversations/${id}/messages`,
    { method: "POST", body: messageInputToFormData(payload) },
  ));
}

export async function postMessagesRead(id: string) {
  return markMessagesReadSchema.parse(await browserApiRequest(
    `/api/conversations/${id}/messages/read`,
    { method: "POST" },
  ));
}
