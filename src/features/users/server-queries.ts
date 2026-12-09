import "server-only";

import { queryOptions } from "@tanstack/react-query";

import { userKeys } from "@/features/users/keys";
import { getUser } from "@/features/users/server";

export const userServerQueries = {
  current: () => queryOptions({
    queryKey: userKeys.current(),
    queryFn: () => getUser(),
    staleTime: 5 * 60 * 1_000,
  }),
};
