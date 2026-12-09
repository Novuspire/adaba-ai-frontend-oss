import { browserApiRequest } from "@/lib/api/browser";
import { caseMessage, caseThread, messageInput } from "./schemas";
import type { z } from "zod";
export async function fetchCaseThread(caseId: string, signal?: AbortSignal, before?: string) {
  return caseThread.parse(await browserApiRequest(`/api/cases/${caseId}/communication${before ? `?before=${before}` : ""}`, { signal }));
}
export async function sendCaseMessage(caseId: string, input: z.input<typeof messageInput>) {
  return caseMessage.parse(await browserApiRequest(`/api/cases/${caseId}/communication`, { method: "POST", body: JSON.stringify(messageInput.parse(input)) }));
}
export async function markCaseRead(caseId: string, messageId: string) {
  return browserApiRequest(`/api/cases/${caseId}/communication/read`, { method: "POST", body: JSON.stringify({ through_message_id: messageId }) });
}
