import "server-only";

import { queryOptions } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { getCase, listCases } from "@/features/cases/server";

export const caseServerQueries = {
  list: () => queryOptions({
    queryKey: caseKeys.list(),
    queryFn: () => listCases(),
    staleTime: 60 * 1_000,
  }),
  detail: (caseId: string) => queryOptions({
    queryKey: caseKeys.detail(caseId),
    queryFn: () => getCase(caseId),
    staleTime: 60 * 1_000,
  }),
};
