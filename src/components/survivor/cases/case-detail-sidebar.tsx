import { ChatCircleIcon, FileTextIcon, UserIcon } from "@phosphor-icons/react/dist/ssr";

import type { CaseDetail } from "@/components/survivor/cases/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LegalNameSharing } from "@/components/preparation/legal-name-sharing";

const stageLabels = { draft: "Draft", submitted: "Submitted", lawyer_assigned: "Lawyer assigned", under_review: "Under Review", evidence_verified: "Evidence Verified", court_ready: "Court Ready", action_needed: "Evidence Verified", closed: "Closed" } as const;
const date = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

export function CaseDetailSidebar({ caseDetail, onMessages }: { caseDetail: CaseDetail; onMessages?: () => void }) {
  const details = [{ label: "Case ID", value: caseDetail.caseNumber }, { label: "Your alias", value: caseDetail.survivorAlias || `Survivor ${caseDetail.caseNumber}` }, { label: caseDetail.dateLabel ?? "Submitted", value: date(caseDetail.submittedAt) }, { label: "Current stage", value: stageLabels[caseDetail.progressStatus ?? caseDetail.status] }, { label: "Last updated", value: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" }).format(new Date(caseDetail.latestUpdateAt)) }];
  return <aside className="flex flex-col gap-5"><Card className="shadow-sm ring-border"><CardHeader><CardTitle className="flex items-center gap-2 text-base font-semibold"><UserIcon aria-hidden="true" className="size-5 text-muted-foreground" />Your legal advisor</CardTitle></CardHeader><CardContent><div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-full bg-brand-blue-surface font-heading text-sm font-bold text-brand-primary">{caseDetail.advisor.initials}</span><div><p className="font-heading font-semibold">{caseDetail.advisor.name}</p><p className="mt-1 text-sm text-muted-foreground">{caseDetail.advisor.name === "Not assigned yet" ? "Your organization will assign a lawyer." : "Assigned to your case"}</p></div></div><Button type="button" onClick={onMessages} disabled={caseDetail.advisor.name === "Not assigned yet"} className="mt-5 w-full"><ChatCircleIcon data-icon="inline-start" aria-hidden="true" />Send a message</Button></CardContent></Card>
    {caseDetail.status !== "draft" ? <LegalNameSharing key={caseDetail.id} caseId={caseDetail.id} audience="survivor" /> : null}
    <Card className="shadow-sm ring-border"><CardHeader><CardTitle className="flex items-center gap-2 text-base font-semibold"><FileTextIcon aria-hidden="true" className="size-5 text-muted-foreground" />Case details</CardTitle></CardHeader><CardContent className="flex flex-col">{details.map((item, index) => <div key={item.label}>{index ? <Separator /> : null}<div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"><span className="text-sm text-muted-foreground">{item.label}</span><span className="text-right font-mono text-sm text-foreground">{item.value}</span></div></div>)}</CardContent></Card></aside>;
}
