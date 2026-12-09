import {
  environmentManager,
  QueryClient,
} from "@tanstack/react-query";

import { queryClientConfig } from "@/lib/query/config";

let browserQueryClient: QueryClient | undefined;
let browserQueryScope: string | undefined;

export function createQueryClient() {
  return new QueryClient(queryClientConfig);
}

export function getQueryClient(scope: string) {
  if (environmentManager.isServer()) {
    return createQueryClient();
  }

  if (!browserQueryClient || browserQueryScope !== scope) {
    browserQueryClient?.clear();
    browserQueryClient = createQueryClient();
    browserQueryScope = scope;
  }

  return browserQueryClient;
}
