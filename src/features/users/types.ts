import { z } from "zod";

import type {
  deleteAccountConfirmationSchema,
  deleteAccountInitiationSchema,
  deleteAccountInputSchema,
  updateUserInputSchema,
  userSchema,
} from "@/features/users/schemas";

export type User = z.infer<typeof userSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountInputSchema>;
export type DeleteAccountInitiation = z.infer<typeof deleteAccountInitiationSchema>;
export type DeleteAccountConfirmation = z.infer<typeof deleteAccountConfirmationSchema>;
