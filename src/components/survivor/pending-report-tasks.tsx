"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { pendingReportTasks } from "@/features/timeline/tasks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function PendingReportTasks({ caseId, onResume }: { caseId?: string; onResume?: () => void }) {
  const query = useQuery({ queryKey: ["pending-report-tasks"], queryFn: async ({ signal }) => pendingReportTasks.parse(await browserApiRequest("/api/report-tasks", { signal })), refetchOnWindowFocus: true, refetchInterval: 30000 });
  if (query.isPending) return null;
  if (query.isError) return <div className="my-5 flex items-center gap-3 text-sm" role="status">Saved tasks couldn’t be loaded.<Button size="sm" variant="ghost" onClick={() => void query.refetch()}>Retry</Button></div>;
  const tasks = query.data.filter(task => !caseId || task.case_id === caseId);
  if (!tasks.length) return null;
  return <section aria-label="Saved for later" className="my-6 rounded-xl border border-border bg-brand-blue-surface/30 p-5">
    <h2 className="font-heading text-base font-semibold">Saved for later</h2>
    <ul className="mt-3 divide-y divide-border">{tasks.map(task => <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div><p className="flex flex-wrap items-center gap-2 text-sm font-medium">{task.label}<Badge variant="secondary">Pending</Badge></p>{!caseId ? <p className="mt-1 text-xs text-muted-foreground">Case #{task.case_no}</p> : null}</div>
      {onResume ? <Button variant="outline" size="sm" onClick={onResume}>Review timeline</Button> : <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/survivor/cases/${task.case_id}?tab=timeline`} />}>Review timeline</Button>}
    </li>)}</ul>
  </section>;
}
