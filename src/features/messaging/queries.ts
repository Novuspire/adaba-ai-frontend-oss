import { queryOptions } from "@tanstack/react-query";

import { fetchConversation, fetchConversations, fetchMessages } from "@/features/messaging/api";
import { messagingKeys } from "@/features/messaging/keys";

export const messagingQueries = {
  conversations: () => queryOptions({
    queryKey: messagingKeys.conversationList(),
    queryFn: ({ signal }) => fetchConversations(signal),
    staleTime: 30 * 1_000,
  }),
  conversation: (id: string) => queryOptions({
    queryKey: messagingKeys.conversation(id),
    queryFn: ({ signal }) => fetchConversation(id, signal),
    staleTime: 30 * 1_000,
  }),
  messages: (id: string) => queryOptions({
    queryKey: messagingKeys.messages(id),
    queryFn: ({ signal }) => fetchMessages(id, signal),
    staleTime: 10 * 1_000,
  }),
};
