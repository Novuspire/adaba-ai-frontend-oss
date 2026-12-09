import { type NextRequest } from "next/server";
import { consentAcceptanceSchema, consentReceiptSchema } from "@/features/consent/schemas";
import { apiRouteSuccess, withApiRoute } from "@/lib/api/route";
import { authenticatedRequest } from "@/lib/auth/dal";

export function POST(request: NextRequest) {
  return withApiRoute(async () => {
    const payload = consentAcceptanceSchema.parse(await request.json());
    const receipt = await authenticatedRequest<unknown>("/case-consents", {
      method: "POST", body: JSON.stringify(payload),
    }, { persistRefresh: true });
    return apiRouteSuccess(consentReceiptSchema.parse(receipt), 201);
  });
}
