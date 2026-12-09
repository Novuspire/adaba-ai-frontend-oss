"use client";

import { useQuery } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { lawyerMembersSchema, type LawyerMember } from "./schemas";

export function useStaffLawyers(initialLawyers: LawyerMember[] | undefined, initialError: string | null) {
  return useQuery({
    queryKey: ["staff", "lawyers"],
    queryFn: async ({ signal }) => lawyerMembersSchema.parse(await browserApiRequest("/api/staff/lawyers", { signal })),
    initialData: initialError ? undefined : initialLawyers,
    staleTime: 0,
    refetchInterval: 15_000,
    refetchOnWindowFocus: "always",
  });
}
