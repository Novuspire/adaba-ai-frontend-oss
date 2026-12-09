import "server-only";

import { queryOptions } from "@tanstack/react-query";

import { caseKeys } from "@/features/cases/keys";
import { getTestimony, listTestimonies } from "@/features/testimony/server";

export const testimonyServerQueries = {
  list: (caseId: string) => queryOptions({
    queryKey: caseKeys.testimonies(caseId),
    queryFn: () => listTestimonies(caseId),
    staleTime: 60 * 1_000,
  }),
  detail: (caseId: string, testimonyId: string) => queryOptions({
    queryKey: caseKeys.testimony(caseId, testimonyId),
    queryFn: () => getTestimony(caseId, testimonyId),
    staleTime: 60 * 1_000,
  }),
};
