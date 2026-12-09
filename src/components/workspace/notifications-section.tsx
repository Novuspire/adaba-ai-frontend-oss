"use client";
import { NewIndicator, newItemHighlight } from "@/components/ui/new-indicator";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { workspaceRequest } from "@/features/workspace/client";
import { notificationPageSchema, type Dashboard, type NotificationPage } from "@/features/workspace/schemas";
export function notificationCopy(item: NotificationPage["items"][number], dashboard: Dashboard) {
  if (item.category === "cases" && /^Case .+ updated$/.test(item.title)) {
    return { heading: item.detail || "Case updated", context: item.title.replace(/ updated$/, ""), detail: "" };
  }
  if (item.category === "messages") {
    const caseLabel = item.title.match(/Case .+$/)?.[0];
    return { heading: dashboard === "survivor" ? "New message from your legal advisor" : dashboard === "lawyer" ? "New message from your client" : "New message", context: caseLabel || "", detail: "" };
  }
  return { heading: item.title, context: "", detail: item.detail };
}
export function WorkspaceNotificationsSection({ dashboard, initialData, initialError }: { dashboard: Dashboard; initialData: NotificationPage | null; initialError: string | null }) {
  const client = useQueryClient(); const key = ["workspace-notifications", dashboard];
  const [unreadOnly, setUnreadOnly] = useState(false); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState("");
  const query = useQuery({ queryKey: key, queryFn: async ({ signal }) => notificationPageSchema.parse(await workspaceRequest(`notifications?dashboard=${dashboard}`, { signal })), initialData: initialData ?? undefined, staleTime: 0, retry: false });
  const data = query.data; const error = query.error?.message ?? (!data ? initialError : null);
  async function mark(ids?: string[]) {
    setBusy(true); setNotice("");
    try { const result = notificationPageSchema.parse(await workspaceRequest(`notifications/read?dashboard=${dashboard}`, { method: "POST", body: JSON.stringify(ids ? { ids } : { all: true }) })); client.setQueryData(key, result); setNotice("Updates marked as read."); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Could not save read status. Please try again."); }
    finally { setBusy(false); }
  }
  const items = (data?.items ?? []).filter(item => !unreadOnly || !item.read);
  return <section className="mx-auto max-w-[1100px] px-5 py-8 sm:px-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-heading text-3xl font-bold text-brand-primary">Notifications</h1><p className="mt-2 text-sm text-muted-foreground">Your latest case, message and feedback updates.</p></div><Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh</Button></div><div className="mt-7 flex flex-wrap items-center justify-between gap-4"><label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={unreadOnly} onChange={e => setUnreadOnly(e.target.checked)} className="size-4 accent-brand-primary" />Unread only</label><Button variant="outline" disabled={busy || !data?.unread_count || Boolean(error)} onClick={() => void mark()}>Mark all as read</Button></div>{notice ? <p role="status" className="mt-4 text-sm">{notice}</p> : null}{error ? <p role="alert" className="mt-5 rounded-xl border bg-card p-5">{error} Use Refresh to retry.</p> : <><p className="mb-3 mt-5 text-sm text-muted-foreground">{data?.unread_count ?? 0} unread in your latest {data?.window_limit ?? 100} updates</p><ul className="divide-y rounded-xl border bg-card">{items.map(item => { const copy = notificationCopy(item, dashboard); return <li key={item.id} className={`flex flex-col gap-3 px-5 py-5 sm:flex-row sm:justify-between ${item.read ? "" : newItemHighlight}`}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={item.category === "messages" ? `${item.href}${item.href.includes("?") ? "&" : "?"}tab=messages` : item.href} onClick={() => { if (!item.read && !busy) void mark([item.id]); }} className="font-heading text-base font-bold leading-6 text-brand-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring sm:text-lg">{copy.heading}</Link>{!item.read ? <NewIndicator label="Unread" /> : null}</div>{copy.context ? <p className="mt-1 text-xs text-muted-foreground">{copy.context}</p> : null}{copy.detail ? <p className="mt-1 text-sm text-muted-foreground">{copy.detail}</p> : null}<time dateTime={item.at} className="mt-2 block text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-GB",{ dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(item.at))} WAT</time></div>{!item.read ? <Button variant="ghost" disabled={busy} onClick={() => void mark([item.id])} className="shrink-0 self-start">Mark as read</Button> : null}</li>; })}{!items.length ? <li className="p-6 text-sm text-muted-foreground">{query.isPending ? "Loading updates…" : unreadOnly ? "You have no unread updates." : "No updates yet. New activity will appear here."}</li> : null}</ul></>}
  </section>;
}
