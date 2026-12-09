import { queryOptions } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { fetchTestimonies, fetchTestimony } from "@/features/testimony/api";

export const testimonyQueries = {
  list: (caseId: string) => queryOptions({
    queryKey: caseKeys.testimonies(caseId),
    queryFn: ({ signal }) => fetchTestimonies(caseId, signal),
    staleTime: 60 * 1_000,
  }),
  detail: (caseId: string, testimonyId: string) => queryOptions({
    queryKey: caseKeys.testimony(caseId, testimonyId),
    queryFn: ({ signal }) => fetchTestimony(caseId, testimonyId, signal),
    staleTime: 60 * 1_000,
  }),
};
