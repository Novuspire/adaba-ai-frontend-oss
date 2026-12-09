import { queryOptions } from "@tanstack/react-query";

import { fetchCase, fetchCases } from "@/features/cases/api";
import { caseKeys } from "@/features/cases/keys";

export const caseQueries = {
  list: () => queryOptions({
    queryKey: caseKeys.list(),
    queryFn: ({ signal }) => fetchCases(signal),
    staleTime: 60 * 1_000,
  }),
  detail: (caseId: string) => queryOptions({
    queryKey: caseKeys.detail(caseId),
    queryFn: ({ signal }) => fetchCase(caseId, signal),
    staleTime: 60 * 1_000,
  }),
};
