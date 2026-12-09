import "server-only";
import { ApiError } from "@/lib/api/client";
import { readLimitedBody } from "@/lib/api/limited-body";
export async function readInvitationBody(
  request: Request,
  limit: number,
): Promise<unknown> {
  const bytes = await readLimitedBody(request, limit);
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new ApiError("The invitation request could not be read.", 400);
  }
}
