import { z } from "zod";
import { consentReceiptSchema } from "@/features/consent/schemas";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { uuidSchema } from "@/lib/api/schemas";
import { authenticatedRequest } from "@/lib/auth/dal";

const transcriptionChoice = z.object({ caseId: uuidSchema }).strict();

export function POST(request: Request) {
  return withApiRoute(async () => {
    requireSameOrigin(request);
    const payload = transcriptionChoice.parse(await request.json());
    const receipt = await authenticatedRequest<unknown>("/case-consents/transcription", {
      method: "POST",
      body: JSON.stringify(payload),
    }, { persistRefresh: true });
    return apiRouteSuccess(consentReceiptSchema.parse(receipt), 201);
  });
}
