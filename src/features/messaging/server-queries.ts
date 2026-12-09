import "server-only";

import { queryOptions } from "@tanstack/react-query";

import { messagingKeys } from "@/features/messaging/keys";
import {
  getConversation,
  listConversations,
  listMessages,
} from "@/features/messaging/server";

export const messagingServerQueries = {
  conversations: () => queryOptions({
    queryKey: messagingKeys.conversationList(),
    queryFn: () => listConversations(),
    staleTime: 30 * 1_000,
  }),
  conversation: (id: string) => queryOptions({
    queryKey: messagingKeys.conversation(id),
    queryFn: () => getConversation(id),
    staleTime: 30 * 1_000,
  }),
  messages: (id: string) => queryOptions({
    queryKey: messagingKeys.messages(id),
    queryFn: () => listMessages(id),
    staleTime: 10 * 1_000,
  }),
};
