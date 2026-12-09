"use client";

import { PendingReportTasks } from "@/components/survivor/pending-report-tasks";
import { SubmitDraftReport } from "./submit-draft-report";
import { UnreadMessageCount } from "@/components/messaging/unread-message-count";
import { useQuery } from "@tanstack/react-query";
import { browserApiRequest } from "@/lib/api/browser";
import { caseSchema } from "@/features/cases/schemas";
import { caseSnapshotSchema, type CaseSnapshot } from "@/features/cases/narrative";
import { z as schema } from "zod";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { z } from "zod";
import type { caseThread } from "@/features/case-messaging/schemas";
import type { Case } from "@/features/cases/types";
import { toCaseDetail } from "@/features/cases/presentation";
import { CaseDetailHeader } from "./case-detail-header";
import { CaseDetailTabs, type CaseDetailTab } from "./case-detail-tabs";
import { CaseOverviewTab } from "./case-overview-tab";
import { CaseMessagesTab } from "./case-messages-tab";
import { CaseEvidenceTab } from "./case-evidence-tab";
import { CaseDocumentsTab } from "./case-documents-tab";
import { LiveCaseTestimonyTab } from "./live-case-testimony-tab";
import { LiveCaseTimelineTab } from "./live-case-timeline-tab";
import { CaseConversation } from "@/components/messaging/case-conversation";
import { buttonVariants } from "@/components/ui/button";

export function LiveCaseDetailPage({ report, viewerId, initialThread, advisorName, survivorAlias, submittedAt, initialSnapshot, workspaceUnavailable, initialTab = "overview" }: {
  initialTab?: "overview" | "messages" | "timeline" | "testimony"; report: Case; viewerId: string; initialThread?: z.infer<typeof caseThread>; advisorName?: string | null; survivorAlias?: string | null; submittedAt?: string | null; initialSnapshot?: CaseSnapshot; workspaceUnavailable?: boolean;
}) {
  const [tab, setTab] = useState<CaseDetailTab>(initialTab);
  const [dirty, setDirty] = useState(false);
  const reduced = useReducedMotion();
  const snapshot = useQuery({
    queryKey: ["survivor-case-snapshot", report.id, viewerId],
    queryFn: async ({ signal }) => {
      const [record, workspace] = await Promise.all([
        browserApiRequest(`/api/cases/${report.id}`, { signal }),
        browserApiRequest(`/api/cases/${report.id}/survivor-workspace`, { signal }),
      ]);
      return { record: caseSchema.parse(record), workspace: caseSnapshotSchema.extend({ alias: schema.string().optional(), advisor: schema.object({ name: schema.string(), average_reply_minutes: schema.number().int().nonnegative().nullable().optional() }).nullable(), submitted_at: schema.string().nullable(), status_text: schema.string().optional(), lawyer_reviewed: schema.boolean().optional(), status: caseSchema.shape.status, action_needed: schema.boolean(), latest_update: schema.object({ text: schema.string(), at: schema.string().datetime({ offset: true }) }) }).parse(workspace) };
    },
    refetchInterval: 10000, refetchOnWindowFocus: true, retry: false, enabled: !dirty,
  });
  const current = snapshot.data ? { ...snapshot.data.record, status: snapshot.data.workspace.status, action_needed: snapshot.data.workspace.action_needed } : report;
  const detail = toCaseDetail(current, snapshot.data ? snapshot.data.workspace.advisor?.name ?? null : advisorName, snapshot.data?.workspace.submitted_at ?? submittedAt);
  detail.survivorAlias = snapshot.data?.workspace.alias ?? survivorAlias ?? undefined;
  detail.snapshot = current.status === "draft" ? undefined : snapshot.data?.workspace ?? initialSnapshot;
  if (snapshot.data) {
    if (snapshot.data.workspace.status_text) detail.description = snapshot.data.workspace.status_text;
    detail.advisor.averageReplyMinutes = snapshot.data.workspace.advisor?.average_reply_minutes;
    detail.latestUpdate = snapshot.data.workspace.latest_update.text;
    detail.latestUpdateAt = snapshot.data.workspace.latest_update.at;
  }
  return <div className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10 lg:py-9">
    <Link href="/survivor/cases" className="mb-5 inline-block text-sm font-semibold text-brand-primary underline underline-offset-4">All cases</Link>
    <CaseDetailHeader caseDetail={detail} />
    <PendingReportTasks caseId={report.id} onResume={() => { if (!dirty || window.confirm("Leave your unsaved changes?")) { setDirty(false); setTab("timeline"); } }} />
    {current.status === "draft" ? <div className="mt-5 flex flex-wrap items-center gap-3">{tab !== "testimony" ? <SubmitDraftReport caseId={current.id} disabled={dirty} /> : null}<Link className={buttonVariants({ variant: "outline" })} href={`/survivor/reports/new/testimony?caseId=${report.id}`}>Continue your draft</Link>{dirty ? <p className="text-sm text-muted-foreground">Save your changes before submitting.</p> : null}</div> : null}
    {snapshot.isError || (workspaceUnavailable && !snapshot.data) ? <p role="status" className="mt-4 text-sm text-muted-foreground">Case updates could not be refreshed. Showing the last loaded information.</p> : null}
    <CaseDetailTabs messageCount={report.status !== "draft" ? <UnreadMessageCount caseId={report.id} viewerId={viewerId} /> : null} value={tab} onValueChange={(next) => { if (!dirty || window.confirm("Leave without saving your changes?")) setTab(next); }} />
    <div className="mt-8"><AnimatePresence mode="wait" initial={false}><motion.div key={tab} initial={reduced ? { opacity: 0.8 } : { opacity: 0.8, transform: "translate3d(0, 6px, 0)" }} animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0.12 : 0.2, ease: [0.23, 1, 0.32, 1] }}>
      {tab === "overview" ? <CaseOverviewTab caseDetail={detail} onMessages={() => setTab("messages")} /> : null}
      {tab === "messages" ? <CaseMessagesTab caseDetail={detail} conversation={report.status === "draft" ? <p className="text-sm text-muted-foreground">Submit this report before messaging your assigned lawyer.</p> : <CaseConversation caseId={report.id} viewerId={viewerId} initialThread={initialThread} appearance="survivor" advisorInitials={detail.advisor.initials} />} /> : null}
      {tab === "testimony" ? <LiveCaseTestimonyTab onDirtyChange={setDirty} report={current} onMessages={() => setTab("messages")} /> : null}
      {tab === "timeline" ? <LiveCaseTimelineTab advisor={detail.advisor} onDirtyChange={setDirty} report={current} onMessages={() => setTab("messages")} /> : null}
      {tab === "evidence" ? <CaseEvidenceTab key={report.id} report={current} /> : null}
      {tab === "documents" ? <CaseDocumentsTab caseNumber={report.case_no} report={current} /> : null}
    </motion.div></AnimatePresence></div>
  </div>;
}
