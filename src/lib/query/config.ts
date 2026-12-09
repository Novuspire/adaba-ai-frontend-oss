import type { QueryClientConfig } from "@tanstack/react-query";

const DEFAULT_STALE_TIME = 60 * 1_000;
const DEFAULT_GC_TIME = 15 * 60 * 1_000;
const MAX_QUERY_RETRIES = 2;

type ErrorWithStatus = {
  status?: unknown;
  response?: { status?: unknown };
};

function getErrorStatus(error: unknown) {
  if (!error || typeof error !== "object") return null;

  const candidate = error as ErrorWithStatus;
  const status = candidate.status ?? candidate.response?.status;

  return typeof status === "number" ? status : null;
}

function shouldRetryQuery(failureCount: number, error: unknown) {
  if (failureCount >= MAX_QUERY_RETRIES) return false;
  if (error instanceof Error && error.name === "AbortError") return false;

  const status = getErrorStatus(error);

  return status === null || status >= 500;
}

export const queryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_STALE_TIME,
      gcTime: DEFAULT_GC_TIME,
      retry: shouldRetryQuery,
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
} satisfies QueryClientConfig;
