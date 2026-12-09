import { describe, expect, it } from "vitest";

import { messagingKeys } from "@/features/messaging/keys";
import { sendMessageInputSchema } from "@/features/messaging/schemas";

describe("messaging contracts", () => {
  it("scopes messages to their conversation", () => {
    expect(messagingKeys.messages("conversation-1")).toEqual([
      "messaging",
      "conversations",
      "detail",
      "conversation-1",
      "messages",
    ]);
  });

  it("requires content or an attachment", () => {
    expect(sendMessageInputSchema.safeParse({}).success).toBe(false);
    expect(sendMessageInputSchema.safeParse({ content: "Hello" }).success).toBe(true);
  });
});
