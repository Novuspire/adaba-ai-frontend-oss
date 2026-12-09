"use client";
import { useQuery } from "@tanstack/react-query";
import { fetchCaseThread } from "@/features/case-messaging/api";

export function UnreadMessageCount({ caseId, viewerId }: { caseId: string; viewerId: string }) {
  const { data } = useQuery({ queryKey: ["case-communication", caseId, viewerId], queryFn: ({ signal }) => fetchCaseThread(caseId, signal), refetchInterval: 10000, retry: false });
  const count = data?.unread_count ?? 0;
  return count > 0 ? <span aria-label={`${count} unread messages`} className="ml-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1.5 text-xs font-semibold tabular-nums text-white">{count > 99 ? "99+" : count}</span> : null;
}
