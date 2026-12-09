import { ArrowRightIcon, BellIcon, ChatCircleIcon, CheckCircleIcon, FileTextIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";

import type { CaseDetail } from "@/components/survivor/cases/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { snapshotText } from "@/features/cases/narrative";

function updateDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(new Date(value));
}

export function CaseOverviewPanels({ caseDetail, onMessages }: { caseDetail: CaseDetail; onMessages?: () => void }) {
  const attention = caseDetail.status === "action_needed";
  return <div className="flex flex-col gap-5">
    {attention ? <section aria-label="Action needed" className="space-y-3 rounded-xl border border-brand-gold-soft bg-brand-warm-surface p-5"><h2 className="flex items-center gap-2 font-heading font-semibold text-brand-gold-ink"><WarningCircleIcon aria-hidden="true" className="size-5" />Action needed</h2><p className="text-sm leading-6">{caseDetail.nextSteps}</p><Button onClick={onMessages} variant="outline">Review request</Button></section> : null}
    <Card className="shadow-sm ring-border"><CardHeader className="grid grid-cols-[40px_1fr] gap-x-4"><span className="flex size-10 items-center justify-center rounded-full bg-success/12 text-success"><CheckCircleIcon aria-hidden="true" className="size-6" weight="fill" /></span><div><CardTitle className="text-base font-semibold">Current status</CardTitle><CardDescription className="mt-2 max-w-2xl leading-6">{caseDetail.description}</CardDescription></div></CardHeader></Card>
    {caseDetail.snapshot ? (
      <Card className="shadow-sm ring-border">
        <CardHeader className="grid grid-cols-[40px_1fr] gap-x-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary">
            <FileTextIcon aria-hidden="true" className="size-5" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">Case snapshot</CardTitle>
            <CardDescription className="mt-2 max-w-2xl break-words leading-6">{snapshotText(caseDetail.snapshot)}</CardDescription>
          </div>
        </CardHeader>
      </Card>
    ) : null}
    <Card className="shadow-sm ring-border"><CardHeader className="grid grid-cols-[40px_1fr] gap-x-4"><span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary"><BellIcon aria-hidden="true" className="size-5" /></span><div><CardTitle className="text-base font-semibold">Latest update</CardTitle><CardDescription className="mt-2 max-w-2xl leading-6">{caseDetail.latestUpdate}</CardDescription><p className="mt-3 font-mono text-xs text-muted-foreground">{updateDate(caseDetail.latestUpdateAt)}</p><Button type="button" onClick={onMessages} size="sm" className="mt-4">{caseDetail.advisor.name !== "Not assigned yet" ? "Message your lawyer" : "View messages"}</Button></div></CardHeader></Card>
    <Card className="shadow-sm ring-border"><CardHeader className="grid grid-cols-[40px_1fr] gap-x-4"><span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary"><ArrowRightIcon aria-hidden="true" className="size-5" /></span><div><CardTitle className="text-base font-semibold">What happens next</CardTitle><CardDescription className="mt-2 max-w-2xl leading-6">{caseDetail.nextSteps}</CardDescription></div></CardHeader><CardContent className="sr-only"><ChatCircleIcon aria-hidden="true" /></CardContent></Card>
  </div>;
}
