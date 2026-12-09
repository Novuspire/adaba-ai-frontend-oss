import { queryOptions } from "@tanstack/react-query";

import { fetchCurrentUser } from "@/features/users/api";
import { userKeys } from "@/features/users/keys";

export const userQueries = {
  current: () => queryOptions({
    queryKey: userKeys.current(),
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    staleTime: 5 * 60 * 1_000,
  }),
};
