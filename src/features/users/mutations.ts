"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  deleteAccount,
  patchCurrentUser,
  requestAccountDeletion,
} from "@/features/users/api";
import { userKeys } from "@/features/users/keys";

export function useUpdateCurrentUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchCurrentUser,
    onSuccess: (user) => queryClient.setQueryData(userKeys.current(), user),
  });
}

export function useRequestAccountDeletion() {
  return useMutation({ mutationFn: requestAccountDeletion });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => queryClient.clear(),
  });
}
