import { consentAcceptanceSchema, consentReceiptSchema } from "@/features/consent/schemas";
import { browserApiRequest } from "@/lib/api/browser";

export async function postConsentAcceptance(input: unknown) {
  const payload = consentAcceptanceSchema.parse(input);
  return consentReceiptSchema.parse(await browserApiRequest("/api/case-consents", {
    method: "POST", body: JSON.stringify(payload),
  }));
}
