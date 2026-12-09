"use client";
import Link from "next/link";
import { Search, Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { workspaceRequest } from "@/features/workspace/client";
import { dashboardRoot, notificationPageSchema, type Dashboard } from "@/features/workspace/schemas";
export function HeaderSearch({ dashboard }: { dashboard: Dashboard }) {
  const href = `/${dashboardRoot(dashboard)}/search`;
  return <><form action={href} role="search" className="relative hidden w-full max-w-[470px] sm:block"><Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="q" type="search" aria-label="Search your workspace" placeholder="Search cases, stories or documents…" minLength={2} maxLength={120} required className="h-10 bg-card pl-10 pr-10" /><button type="submit" aria-label="Submit search" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-brand-primary focus-visible:ring-2 focus-visible:ring-ring"><Search aria-hidden="true" className="size-4" /></button></form><Button nativeButton={false} render={<Link href={href} />} variant="ghost" size="icon" aria-label="Search your workspace" className="sm:hidden"><Search aria-hidden="true" /></Button></>;
}
export function HeaderNotifications({ dashboard }: { dashboard: Dashboard }) {
  const query = useQuery({ queryKey: ["workspace-notifications", dashboard], queryFn: async ({ signal }) => notificationPageSchema.parse(await workspaceRequest(`notifications?dashboard=${dashboard}`, { signal })), staleTime: 30000, refetchInterval: 60000, retry: false });
  const unread = query.isError ? 0 : query.data?.unread_count ?? 0;
  return <Button nativeButton={false} render={<Link href={`/${dashboardRoot(dashboard)}/notifications`} />} variant="ghost" size="icon" aria-label={`Notifications${unread ? `, ${unread} unread ${unread === 1 ? "update" : "updates"}` : ""}`} className="relative shrink-0"><Bell aria-hidden="true" />{unread > 0 ? <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-white" aria-hidden="true">{unread > 99 ? "99+" : unread}</span> : null}</Button>;
}
