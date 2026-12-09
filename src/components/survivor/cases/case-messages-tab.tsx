"use client";

import { ChatCircleIcon, ClockIcon, FileTextIcon, StarIcon, UserIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import type { CaseDetail } from "@/components/survivor/cases/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const formatDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
const stage = { draft: "Draft", submitted: "Submitted", lawyer_assigned: "Lawyer assigned", under_review: "Under Review (2/6)", evidence_verified: "Evidence Verified (4/6)", court_ready: "Court Ready (5/6)", action_needed: "Evidence Verified (4/6)", closed: "Closed (6/6)" } as const;

export function CaseMessagesTab({ caseDetail, conversation }: { caseDetail: CaseDetail; conversation: ReactNode }) {
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.72fr)]">
    <Card className="min-h-[430px] gap-0 py-0 shadow-none ring-border"><CardHeader className="border-b px-5 py-5"><CardTitle className="flex items-center gap-2 text-base font-semibold text-brand-primary"><ChatCircleIcon aria-hidden="true" className="size-5" />Messages with legal advisor — {caseDetail.advisor.name}</CardTitle></CardHeader><CardContent className="flex flex-1 flex-col px-5 py-5">{conversation}</CardContent></Card>
    <aside className="flex flex-col gap-4"><Card className="shadow-none ring-border"><CardHeader><CardTitle className="flex items-center gap-2 text-sm font-semibold"><FileTextIcon aria-hidden="true" className="size-5 text-brand-primary" />Case summary</CardTitle></CardHeader><CardContent className="flex flex-col gap-3"><div className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">Case ID</span><span className="font-mono">{caseDetail.caseNumber}</span></div><Separator /><div className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">{caseDetail.dateLabel ?? "Submitted"}</span><span>{formatDate(caseDetail.submittedAt)}</span></div><Separator /><div className="flex flex-wrap items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">Current stage</span><Badge variant="secondary" className="text-brand-primary">{stage[caseDetail.progressStatus ?? caseDetail.status]}</Badge></div></CardContent></Card>
      <Card className="shadow-none ring-border"><CardHeader><CardTitle className="flex items-center gap-2 text-sm font-semibold"><UserIcon aria-hidden="true" className="size-5 text-brand-primary" />Assigned advisor</CardTitle></CardHeader><CardContent className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-surface font-heading text-xs font-bold text-brand-primary">{caseDetail.advisor.initials}</span><div><p className="font-heading text-sm font-semibold">{caseDetail.advisor.name}</p><CardDescription className="mt-1 flex items-center gap-1 text-xs"><ClockIcon aria-hidden="true" className="size-3.5" />{caseDetail.advisor.averageReplyMinutes != null ? `Average reply: ${caseDetail.advisor.averageReplyMinutes < 1 ? "under a minute" : caseDetail.advisor.averageReplyMinutes < 60 ? `${caseDetail.advisor.averageReplyMinutes} minutes` : `${Math.round(caseDetail.advisor.averageReplyMinutes / 60)} hours`}` : "Response time not yet established"}</CardDescription></div></CardContent></Card>
      <Card className="shadow-none ring-border"><CardHeader><CardTitle className="flex items-center gap-2 text-sm font-semibold"><StarIcon aria-hidden="true" className="size-5 text-brand-gold-ink" />Next step</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">{caseDetail.nextSteps}</p></CardContent></Card>
    </aside>
  </div>;
}
