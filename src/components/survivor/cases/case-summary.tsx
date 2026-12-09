import { CheckCircleIcon, FolderIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";

import type { CaseListItem } from "@/components/survivor/cases/types";
import { Card, CardContent } from "@/components/ui/card";

export function CaseSummary({ cases }: { cases: CaseListItem[] }) {
  const summaries = [
    { label: "Active", value: cases.filter((item) => item.status !== "closed" && item.status !== "draft").length, icon: FolderIcon, tone: "bg-brand-blue-surface text-brand-primary" },
    { label: "Needs Attention", value: cases.filter((item) => item.status === "action_needed").length, icon: WarningCircleIcon, tone: "bg-brand-warm-surface text-brand-gold-ink" },
    { label: "Closed", value: cases.filter((item) => item.status === "closed").length, icon: CheckCircleIcon, tone: "bg-success/10 text-success" },
  ];

  return <section aria-label="Case summary" className="grid gap-5 md:grid-cols-3">{summaries.map(({ label, value, icon: Icon, tone }) => <Card key={label} className="py-0 shadow-sm ring-border"><CardContent className="flex items-center gap-5 p-6"><span className={`flex size-16 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon aria-hidden="true" className="size-8" /></span><div><strong className="font-heading text-3xl font-bold tabular-nums">{value}</strong><p className="mt-1 text-base text-muted-foreground">{label}</p></div></CardContent></Card>)}</section>;
}
