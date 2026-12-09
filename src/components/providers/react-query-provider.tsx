"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";

import { getQueryClient } from "@/lib/query/get-query-client";

type ReactQueryProviderProps = {
  children: ReactNode;
  scope: string;
};

export function ReactQueryProvider({
  children,
  scope,
}: ReactQueryProviderProps) {
  const queryClient = getQueryClient(scope);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}
