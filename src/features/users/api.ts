import {
  deleteAccountConfirmationSchema,
  deleteAccountInitiationSchema,
  deleteAccountInputSchema,
  updateUserInputSchema,
  userSchema,
} from "@/features/users/schemas";
import type { DeleteAccountInput, UpdateUserInput } from "@/features/users/types";
import { browserApiRequest } from "@/lib/api/browser";

export async function fetchCurrentUser(signal?: AbortSignal) {
  return userSchema.parse(await browserApiRequest("/api/users/me", { signal }));
}

export async function patchCurrentUser(input: UpdateUserInput) {
  const payload = updateUserInputSchema.parse(input);
  return userSchema.parse(await browserApiRequest("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  }));
}

export async function requestAccountDeletion() {
  return deleteAccountInitiationSchema.parse(await browserApiRequest(
    "/api/users/me/delete/initiate",
    { method: "POST" },
  ));
}

export async function deleteAccount(input: DeleteAccountInput) {
  const payload = deleteAccountInputSchema.parse(input);
  return deleteAccountConfirmationSchema.parse(await browserApiRequest(
    "/api/users/me/delete/confirm",
    { method: "POST", body: JSON.stringify(payload) },
  ));
}
