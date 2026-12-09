"use client";

import Link from "next/link";
import type { Case } from "@/features/cases/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export const reportStatusLabels: Record<Case["status"], string> = {
  draft: "Draft", submitted: "Submitted", under_review: "Under review", lawyer_assigned: "Lawyer assigned",
  evidence_verified: "Evidence verified", court_ready: "Court ready", closed: "Closed",
};

export function SavedReportsSection({ reports }: { reports: Case[] }) {
  return <section className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-heading text-3xl font-bold text-brand-primary">My Cases</h1>
      <Link href="/survivor/reports/new" className={buttonVariants()}>Start a report</Link>
    </div>
    {reports.length === 0 ? <p className="mt-8 text-muted-foreground">Your saved reports will appear here.</p> :
      <ul className="mt-6 space-y-4">{reports.map(report => <li key={report.id}>
        <Card><CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div><h2 className="font-heading text-lg font-semibold">Case #{report.case_no}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{report.evidences.length} evidence {report.evidences.length === 1 ? "item" : "items"}</p></div>
          <div className="flex items-center gap-4"><Badge variant="secondary">{reportStatusLabels[report.status]}</Badge>
            <Link href={`/survivor/cases/${report.id}`} className={buttonVariants({ variant: "outline" })}>View report</Link></div>
        </CardContent></Card>
      </li>)}</ul>}
  </section>;
}
