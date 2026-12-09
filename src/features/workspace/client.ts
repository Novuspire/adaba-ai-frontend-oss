import { browserApiRequest } from "@/lib/api/browser";
export function workspaceRequest<T>(path: string, init: RequestInit = {}) {
  return browserApiRequest<T>(`/api/workspace/${path}`, { ...init, signal: init.signal ?? AbortSignal.timeout(20000) });
}
