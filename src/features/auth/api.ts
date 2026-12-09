import { messageSchema } from "@/lib/api/schemas";
import { browserApiRequest } from "@/lib/api/browser";

export async function endSession() {
  return messageSchema.parse(await browserApiRequest("/api/auth/logout", {
    method: "POST",
  }));
}
