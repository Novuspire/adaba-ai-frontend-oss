export const messagingKeys = {
  all: ["messaging"] as const,
  conversations: () => [...messagingKeys.all, "conversations"] as const,
  conversationList: () => [...messagingKeys.conversations(), "list"] as const,
  conversation: (id: string) => [...messagingKeys.conversations(), "detail", id] as const,
  messages: (id: string) => [...messagingKeys.conversation(id), "messages"] as const,
};
