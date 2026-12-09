"use client";

import Link from "next/link";
import { CaseConversation } from "@/components/messaging/case-conversation";
import type { z } from "zod";
import type { caseThread } from "@/features/case-messaging/schemas";
import type { Case } from "@/features/cases/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { reportStatusLabels } from "@/components/survivor/reports/saved-reports-section";

function webLink(value: string | null | undefined) {
  if (!value) return null;
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? value : null; }
  catch { return null; }
}

export function SavedCaseSection({ report, viewerId, initialThread }: { report: Case; viewerId: string; initialThread?: z.infer<typeof caseThread> }) {
  return <section className="mx-auto w-full max-w-[1000px] px-5 py-8 sm:px-8">
    <Link href="/survivor/cases" className="text-sm text-brand-primary underline underline-offset-4">All cases</Link>
    <header className="mt-5 flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-heading text-3xl font-bold text-brand-primary">Case #{report.case_no}</h1>
      <Badge variant="secondary">{reportStatusLabels[report.status]}</Badge>
    </header>
    {report.status === "draft" && <div className="mt-5">
      <Link href={`/survivor/reports/new/testimony?caseId=${report.id}`} className={buttonVariants()}>Continue your draft</Link>
    </div>}
    <p className="mt-5 text-sm text-muted-foreground">{report.lawyer_sharing_allowed ? "Sharing with an assigned lawyer is allowed." : "Sharing with a lawyer is turned off for this report."}</p>
    <Card className="mt-6"><CardHeader><CardTitle>Your story</CardTitle></CardHeader><CardContent className="space-y-5">
      {report.testimonies.map(item => <article key={item.id}>
        <p className="whitespace-pre-wrap break-words text-sm leading-7">{item.text ?? "No written testimony saved."}</p>
        {typeof item.additional_context?.reported_date === "string" && <p className="mt-3 text-sm text-muted-foreground">Reported date: {item.additional_context.reported_date}</p>}
      </article>)}
    </CardContent></Card>
    <Card className="mt-6"><CardHeader><CardTitle>Saved evidence</CardTitle></CardHeader><CardContent>
      {report.evidences.length === 0 ? <p className="text-sm text-muted-foreground">No evidence added.</p> : <ul className="space-y-4">{report.evidences.map(item => {
        const link = webLink(item.link);
        return <li key={item.id} className="rounded-lg border border-border p-4">
          <p className="break-words font-medium">{item.media?.original_filename ?? item.link ?? "Evidence"}</p>
          {item.context && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.context}</p>}
          {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-brand-primary underline">Open evidence link</a>}
        </li>;
      })}</ul>}
    </CardContent></Card>
    {report.status !== "draft" && <Card className="mt-6" id="messages"><CardHeader><CardTitle>Messages with your lawyer</CardTitle></CardHeader><CardContent><CaseConversation key={report.id} caseId={report.id} viewerId={viewerId} initialThread={initialThread} /></CardContent></Card>}
  </section>;
}
