"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  postConversation,
  postMessage,
  postMessagesRead,
} from "@/features/messaging/api";
import { messagingKeys } from "@/features/messaging/keys";
import type { Conversation, Message, SendMessageInput } from "@/features/messaging/types";

function mergeById<T extends { id: string }>(items: T[] | undefined, item: T) {
  if (!items) return [item];
  const existingIndex = items.findIndex((current) => current.id === item.id);
  if (existingIndex === -1) return [...items, item];
  return items.map((current) => current.id === item.id ? item : current);
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postConversation,
    onSuccess: (conversation) => {
      queryClient.setQueryData(messagingKeys.conversation(conversation.id), conversation);
      queryClient.setQueryData<Conversation[]>(
        messagingKeys.conversationList(),
        (current) => mergeById(current, conversation),
      );
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, input }: {
      conversationId: string;
      input: SendMessageInput;
    }) => postMessage(conversationId, input),
    onSuccess: (message, { conversationId }) => {
      queryClient.setQueryData<Message[]>(
        messagingKeys.messages(conversationId),
        (current) => mergeById(current, message),
      );
      queryClient.setQueryData<Conversation[]>(
        messagingKeys.conversationList(),
        (current) => current?.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, last_message: message, last_updated: message.date_added }
            : conversation
        ),
      );
      void queryClient.invalidateQueries({
        queryKey: messagingKeys.conversation(conversationId),
        exact: true,
      });
    },
  });
}

export function useMarkMessagesRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postMessagesRead,
    onSuccess: (result) => {
      queryClient.setQueryData<Message[]>(
        messagingKeys.messages(result.conversation_id),
        (current) => current?.map((message) => ({
          ...message,
          is_read: true,
          read_at: message.read_at ?? result.read_at,
        })),
      );
      queryClient.setQueryData<Conversation[]>(
        messagingKeys.conversationList(),
        (current) => current?.map((conversation) =>
          conversation.id === result.conversation_id
            ? { ...conversation, unread_count: 0 }
            : conversation
        ),
      );
    },
  });
}
