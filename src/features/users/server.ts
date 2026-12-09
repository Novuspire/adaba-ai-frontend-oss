import "server-only";

import {
  deleteAccountConfirmationSchema,
  deleteAccountInitiationSchema,
  deleteAccountInputSchema,
  updateUserInputSchema,
  userSchema,
} from "@/features/users/schemas";
import type { DeleteAccountInput, UpdateUserInput } from "@/features/users/types";
import { parseApiResponse } from "@/lib/api/validation";
import { authenticatedRequest } from "@/lib/auth/dal";
import { clearAuthSession } from "@/lib/auth/session";

export async function getUser(persistRefresh = false) {
  const response = await authenticatedRequest<unknown>(
    "/users/me",
    {},
    { persistRefresh },
  );
  return parseApiResponse(userSchema, response);
}

export async function updateUser(input: UpdateUserInput) {
  const payload = updateUserInputSchema.parse(input);
  const response = await authenticatedRequest<unknown>(
    "/users/me",
    { method: "PATCH", body: JSON.stringify(payload) },
    { persistRefresh: true },
  );
  return parseApiResponse(userSchema, response);
}

export async function initiateAccountDeletion() {
  const response = await authenticatedRequest<unknown>(
    "/users/me/delete/initiate",
    { method: "POST" },
    { persistRefresh: true },
  );
  return parseApiResponse(deleteAccountInitiationSchema, response);
}

export async function confirmAccountDeletion(input: DeleteAccountInput) {
  const payload = deleteAccountInputSchema.parse(input);
  const response = await authenticatedRequest<unknown>(
    "/users/me/delete/confirm",
    { method: "POST", body: JSON.stringify(payload) },
    { persistRefresh: true },
  );
  const confirmation = parseApiResponse(deleteAccountConfirmationSchema, response);
  await clearAuthSession();
  return confirmation;
}
