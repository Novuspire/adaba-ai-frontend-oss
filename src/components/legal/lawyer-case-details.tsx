"use client";

import { ArrowLeft, BookOpen, Check, ChevronRight, CircleAlert, Clock3, FileText, Folder, MessageCircle, Paperclip, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState, useTransition, type KeyboardEvent } from "react";

import { CaseProgressActions } from "@/components/cases/case-progress-actions";
import { FrameworkAssessment } from "@/components/cases/framework-assessment";
import { SurvivorIntakePanel } from "@/components/cases/survivor-intake";
import { CaseConversation } from "@/components/messaging/case-conversation";
import { UnreadMessageCount } from "@/components/messaging/unread-message-count";
import { LegalNameSharing } from "@/components/preparation/legal-name-sharing";
import { ReportedConduct } from "@/components/preparation/reported-conduct";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { caseForUi } from "@/features/legal-workspace/adapters";
import { legalCaseHref, legalCasesHref, legalKnowledgeHref, readLegalCaseTab, type LegalCasesInput, type LegalCaseTab } from "@/features/legal-workspace/navigation";
import type { LegalDetail } from "@/features/legal-workspace/schemas";
import { getCaseLegalSources, getCaseResearchSources } from "@/features/legal-workspace/sources";
import { browserApiRequest } from "@/lib/api/browser";
import { formatCaseSubmission } from "@/lib/case-submission-date";

import { ClassificationEditor } from "./classification-editor";
import { LawyerCaseDocuments } from "./lawyer-case-documents";
import { LawyerCaseEvidence } from "./lawyer-case-evidence";
import { LawyerCaseProgress } from "./lawyer-case-progress";
import { LawyerCaseSafetyNotice } from "./lawyer-case-safety-notice";
import { LawyerCaseTestimony } from "./lawyer-case-testimony";
import { LawyerCaseTimeline } from "./lawyer-case-timeline";
import type { LawyerCaseRecord } from "./lawyer-cases-data";

const caseTabs = [
  { id: "overview", label: "Overview", icon: FileText },
  { id: "testimony", label: "Testimony", icon: MessageCircle },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "evidence", label: "Evidence", icon: Paperclip },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "documents", label: "Documents", icon: Folder },
  { id: "safety", label: "Safety & privacy", icon: Shield },
] as const;

function CaseSummary({ caseItem }: { caseItem: LawyerCaseRecord }) {
  const reportedDate = formatCaseSubmission(caseItem.reportedOn).detail;
  const details = [
    { label: "Report submitted", value: caseItem.reportedOn ? <time dateTime={caseItem.reportedOn}>{reportedDate}</time> : reportedDate },
    { label: "Evidence items", value: caseItem.evidenceCount },
    { label: "Survivor alias", value: caseItem.alias },
    { label: "Latest message", value: caseItem.latestMessage },
  ];

  return (
    <Card className="dashboard-typography border-border p-4 shadow-none ring-0 sm:p-5">
      <h2 className="dashboard-type-card-title font-heading font-bold text-foreground">Case snapshot</h2>
      <p className="dashboard-type-data mt-1.5 leading-[1.55] text-muted-foreground">
        {caseItem.description}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4 sm:grid-cols-4">
        {details.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="dashboard-type-meta text-muted-foreground">{label}</dt>
            <dd className="dashboard-type-data mt-0.5 break-words font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function AssignmentReview({
  caseItem,
  reviewed,
  onReviewed,
}: {
  caseItem: LawyerCaseRecord;
  reviewed: boolean;
  onReviewed: () => void;
}) {
  return (
    <Card id="case-assignment-review" className="dashboard-typography flex scroll-mt-24 flex-col gap-3 border-border p-4 shadow-none ring-0 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <div className="min-w-0 flex-1">
        <h2 className="dashboard-type-card-title font-heading font-bold text-foreground">Assignment review</h2>
        {!reviewed ? <p className="dashboard-type-data mt-1 leading-5 text-muted-foreground">Read the testimony, evidence and case context first.</p> : null}
      </div>
      <Button
        type="button"
        size="xs"
        disabled={reviewed || caseItem.detail?.closed}
        onClick={onReviewed}
        className="dashboard-type-meta h-9 shrink-0 self-start bg-brand-primary-dark px-3 text-white hover:bg-brand-primary sm:self-auto"
      >
        {reviewed ? <><Check aria-hidden="true" className="size-3" /> Case reviewed</> : "Mark case reviewed"}
      </Button>
      <span aria-live="polite" className="sr-only">
        {reviewed ? `Case ${caseItem.caseNumber} review recorded.` : ""}
      </span>
    </Card>
  );
}

function AnalysisCard({
  caseItem,
  detail,
  confirmed,
  onConfirm,
  onSaved,
  knowledgeHref,
  draftOpen,
  onDraftOpenChange,
  saving,
}: {
  caseItem: LawyerCaseRecord;
  detail: LegalDetail;
  knowledgeHref: string;
  confirmed: boolean;
  onConfirm: () => void;
  onSaved: () => void;
  draftOpen: boolean;
  onDraftOpenChange: (value: boolean) => void;
  saving: boolean;
}) {
  const { status, assessment } = detail.assessment;
  const hasDraft = status === "complete" && Boolean(assessment);
  const reportedConduct = hasDraft ? assessment?.result.reported_conduct ?? [] : [];
  const generating = status === "queued" || status === "processing";
  const sources = getCaseLegalSources(detail);
  const research = getCaseResearchSources(detail, sources);
  const canReview = hasDraft && detail.assignment_reviewed && !detail.closed;
  return (
    <Card id="case-analysis" className="dashboard-typography scroll-mt-24 border-border p-4 shadow-none ring-0 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="dashboard-type-card-title font-heading font-bold text-foreground">Case assessment</h2>
        <div className="flex flex-wrap items-center gap-2">
          {confirmed || !hasDraft ? <Badge variant="outline" className={`dashboard-type-meta h-7 rounded-full px-2 font-medium ${confirmed ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
            {confirmed ? "Reviewed" : generating ? "Preparing draft" : "No AI draft"}
          </Badge> : null}
          {hasDraft ? <Button type="button" size="sm" variant={confirmed || detail.closed ? "soft-outline" : "default"}
            aria-expanded={draftOpen} aria-controls="case-assessment-draft" onClick={() => onDraftOpenChange(!draftOpen)}>
            {draftOpen ? "Hide draft review" : confirmed || detail.closed ? "View AI draft" : "Review AI draft"}
          </Button> : null}
        </div>
      </div>

      {hasDraft ? <section id="case-assessment-draft" hidden={!draftOpen} aria-labelledby="draft-review-heading" className="mt-3 space-y-3 rounded-lg border border-border bg-muted/40 p-3 sm:p-4">
        <h3 id="draft-review-heading" className="dashboard-type-label font-heading font-semibold">Draft review</h3>
        {assessment?.result.summary?.length ? <ul className="space-y-1 text-sm leading-6 text-foreground">
          {assessment.result.summary.map((item, index) => <li key={index}>{item.text}</li>)}
        </ul> : null}
        {assessment?.result.possible_violations.length ? <dl className="space-y-2 text-sm leading-6">
          {assessment.result.possible_violations.map((item, index) => <div key={index}>
            <dt className="font-semibold">{item.category}</dt>
            <dd className="text-muted-foreground">{item.reasoning}</dd>
          </div>)}
        </dl> : <p className="text-sm text-muted-foreground">Review the reported conduct and any research leads. You can record your review even when the draft has no suggested classifications.</p>}
        {canReview ? <div className="flex flex-wrap items-center gap-2">
          {!confirmed ? <Button type="button" size="sm" onClick={onConfirm} disabled={saving}>
            {caseItem.conduct.length ? "Confirm classifications" : "Mark assessment reviewed"}
          </Button> : null}
          <ClassificationEditor key={`${assessment?.id}:${detail.reviews.case_summary?.id}`} caseItem={caseItem} onSaved={onSaved} />
        </div> : !detail.closed ? <a href="#case-assignment-review" className="inline-flex min-h-10 items-center rounded-sm text-sm font-semibold text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
          Review the assignment before saving
        </a> : <p className="text-sm text-muted-foreground">This case is closed. The draft is read-only.</p>}
      </section> : null}
      {reportedConduct.length > 0 ? (
        <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3">
          <ReportedConduct items={reportedConduct} />
        </div>
      ) : null}
      <div className="mt-3 grid gap-4 md:grid-cols-2 md:gap-5">
        <section aria-labelledby="conduct-heading" className="min-w-0">
          <h3 id="conduct-heading" className="dashboard-type-label mb-2 font-heading font-semibold text-foreground">{caseItem.detail?.reviews.case_summary?.reviewed_violations != null ? "Reviewed classifications" : "Suggested classifications"}</h3>
          {!caseItem.conduct.length ? <p className="text-sm text-muted-foreground">{detail.reviews.case_summary?.reviewed_violations != null ? "No violations identified in review." : hasDraft ? "No source-backed classification suggested." : "No suggestions yet."}</p> : null}
          <ul className="flex flex-wrap gap-1.5">
            {caseItem.conduct.map((conduct, index) => (
              <li key={conduct}>
                <Badge className={`dashboard-type-meta h-auto max-w-full whitespace-normal rounded-full px-2 py-1 font-medium leading-[1.3] ${index === 0 ? "bg-rose-50 text-rose-700" : index === 1 ? "bg-sky-50 text-sky-700" : index === 2 ? "bg-purple-50 text-purple-700" : "bg-blue-50 text-blue-700"}`}>
                  {conduct}
                </Badge>
              </li>
            ))}
          </ul>
          {hasDraft && caseItem.conduct.length > 0 ? <p className="dashboard-type-meta mt-2 text-muted-foreground">{caseItem.confidence === null ? "Confidence not calibrated" : `${caseItem.confidence}% classification confidence`}</p> : null}
        </section>

        <section aria-labelledby="resources-heading" className="min-w-0">
          <h3 id="resources-heading" className="dashboard-type-label mb-2 font-heading font-semibold text-foreground">Legal sources</h3>
          {!sources.length ? <p className="text-sm text-muted-foreground">{detail.reviews.case_summary?.reviewed_violations != null ? "No sources selected." : "No legal sources cited yet."}</p> : null}
          {research.length ? <p className="mt-1 text-sm text-muted-foreground">{research.length} retrieved {research.length === 1 ? "passage" : "passages"} available for research.</p> : null}
          <ul className="grid gap-1">
            {sources.map((source) => (
              <li key={source.anchor} className="rounded-md border border-border/80 bg-card">
                <a href={`${knowledgeHref}#${source.anchor}`} className="dashboard-type-meta flex min-h-9 items-center gap-2 rounded-md px-2 py-1.5 text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                  <FileText aria-hidden="true" className="size-3 shrink-0" />
                  <span className="min-w-0 flex-1 wrap-anywhere">{source.title}</span>
                  <ChevronRight aria-hidden="true" className="size-3 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
        <Link href={knowledgeHref} prefetch={false} className={buttonVariants({ variant: "soft-outline", size: "sm", className: "dashboard-type-meta" })}>
          <BookOpen aria-hidden="true" className="size-3" /> Explore legal resources
        </Link>
      </div>
    </Card>
  );
}

function PendingActions({
  actions,
  documentsHref,
  evidenceHref,
  onOpenDraft,
}: {
  actions: string[];
  documentsHref: string;
  evidenceHref: string;
  onOpenDraft: () => void;
}) {
  const links: Record<string, string> = {
    "Review case assessment": "#case-analysis",
    "Review evidence": evidenceHref,
  };
  return (
    <Card className="dashboard-typography border-border p-4 shadow-none ring-0 sm:p-5">
      <h2 className="dashboard-type-card-title font-heading font-bold text-foreground">Pending actions</h2>
      {actions.length === 0 ? (
        <p className="dashboard-type-data mt-1 text-muted-foreground">No pending actions.</p>
      ) : (
        <ul className="mt-2">
          {actions.map((action) => (
            <li key={action} className="border-b border-border/60 last:border-0">
              <Link href={links[action] ?? documentsHref} onClick={action === "Review case assessment" ? onOpenDraft : undefined} className="dashboard-type-data flex min-h-10 items-center justify-between gap-2 rounded-sm font-medium text-brand-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                {action}
                <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function LawyerCaseDetails({ detail, listInput }: { detail: LegalDetail; listInput: LegalCasesInput }) {
  const router = useRouter();
  const search = useSearchParams();
  const reduceMotion = useReducedMotion();
  const [refreshing, startRefresh] = useTransition();
  const [draftOpen, setDraftOpen] = useState(false);
  const activeTab = readLegalCaseTab(search.get("tab"));
  const caseItem = caseForUi(detail.case, detail);
  const documentsHref = legalCaseHref(detail.id, "documents", listInput);
  const safetyHref = legalCaseHref(detail.id, "safety", listInput);
  const onSaved = () => startRefresh(() => router.refresh());

  function setActiveTab(tab: LegalCaseTab) {
    if (tab !== activeTab) window.history.replaceState(null, "", legalCaseHref(detail.id, tab, listInput));
  }

  const reviewed = caseItem.detail?.assignment_reviewed ?? false;
  const confirmed = Boolean(caseItem.detail?.reviews.case_summary?.by_current_user && caseItem.detail.reviews.case_summary.decision === "reviewed");
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  async function review(kind: "assignment" | "classification") {
    if (busy || refreshing || detail.closed || (kind === "classification" && !reviewed)) return;
    setBusy(true); setError(null);
    try {
      if (kind === "assignment") await browserApiRequest(`/api/legal/cases/${caseItem.id}/assignment-review`, { method: "POST", body: JSON.stringify({ case_hash_key: detail.case_hash_key, assignment_revision: detail.assignment_revision }) });
      else {
        const assessment = detail.assessment.assessment;
        if (!assessment) throw new Error("No current assessment is available.");
        await browserApiRequest(`/api/review/cases/${caseItem.id}/document-reviews`, { method: "POST", body: JSON.stringify({ assessment_id: assessment.id, document_type: "case_summary", expected_review_id: detail.reviews.case_summary?.id ?? null, decision: "reviewed", notes: caseItem.conduct.length ? "Classifications reviewed by the assigned lawyer." : "Assessment reviewed. The draft had no suggested classifications." }) });
      }
      onSaved();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The review could not be saved."); }
    finally { setBusy(false); }
  }
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % caseTabs.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + caseTabs.length) % caseTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = caseTabs.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = caseTabs[nextIndex];
    if (!nextTab) return;
    setActiveTab(nextTab.id);
    tabButtonRefs.current[nextIndex]?.focus();
  };

  return (
    <motion.section
      aria-labelledby="case-heading"
      aria-busy={refreshing}
      initial={reduceMotion ? false : { opacity: 0.94, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="dashboard-typography mx-auto grid w-full max-w-[1500px] min-w-0 content-start gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-7"
    >
      <Link href={legalCasesHref(listInput)} className="dashboard-type-data inline-flex min-h-10 w-fit items-center gap-2 rounded-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to My Cases
      </Link>
      <Card className="overflow-hidden border-border p-0 shadow-none ring-0">
        <div className="p-4 pb-3 sm:px-5 sm:pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 id="case-heading" className="dashboard-type-page-title font-heading font-bold tracking-[-0.03em] text-foreground">
                Case #{caseItem.caseNumber}
              </h1>
              {caseItem.priority === "high" ? (
                <Badge className="dashboard-type-meta h-6 gap-1 rounded-full bg-rose-50 px-2 font-semibold text-rose-600">
                  <CircleAlert aria-hidden="true" className="size-3" /> High priority
                </Badge>
              ) : null}
            </div>
            <Badge variant="secondary" className="dashboard-type-meta h-6 rounded-full bg-blue-50 px-2 font-medium text-blue-700">
              {detail.case.status_label} · {caseItem.stage}/6 complete
            </Badge>
          </div>
          <div className="mt-4"><LawyerCaseProgress detail={detail} completed={caseItem.progress ?? []} listInput={listInput} /></div>
        </div>

        <div role="tablist" aria-label={`Case ${caseItem.caseNumber} details`} className="grid grid-cols-4 border-t border-border px-2 sm:flex sm:overflow-x-auto sm:px-4">
          {caseTabs.map(({ id, label, icon: Icon }, index) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                id={`case-tab-${id}`}
                type="button"
                ref={(node) => { tabButtonRefs.current[index] = node; }}
                role="tab"
                aria-selected={selected}
                aria-controls={selected ? `case-panel-${id}` : undefined}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`dashboard-type-label relative flex min-h-11 min-w-0 items-center justify-center gap-1.5 px-1 py-1 text-center font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:shrink-0 sm:px-3 ${selected ? "text-brand-primary-dark" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Icon aria-hidden="true" className="hidden size-3 shrink-0 sm:block" />
                <span>{label}</span>{id === "messages" && caseItem.id && caseItem.detail ? <UnreadMessageCount caseId={caseItem.id} viewerId={caseItem.detail.viewer_id} /> : null}
                {selected ? <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-primary-dark" /> : null}
              </button>
            );
          })}
        </div>
      </Card>

      {error ? <p role="alert" className="rounded-lg border border-border p-4 text-sm">{error}</p> : null}
      {busy ? <p role="status" className="text-sm">Saving review…</p> : null}
      <div role="tabpanel" id={`case-panel-${activeTab}`} aria-labelledby={`case-tab-${activeTab}`} tabIndex={0} className="min-w-0 focus-visible:outline-2 focus-visible:outline-ring">
        {activeTab === "overview" ? (
          <div className="grid gap-4">
            <LawyerCaseSafetyNotice caseId={detail.id} safetyHref={safetyHref} />
            <CaseSummary caseItem={caseItem} />
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <div className="grid min-w-0 gap-4">
                <AssignmentReview caseItem={caseItem} reviewed={reviewed} onReviewed={() => { void review("assignment"); }} />
                <AnalysisCard caseItem={caseItem} detail={detail} confirmed={confirmed} onSaved={onSaved} onConfirm={() => { void review("classification"); }}
                  knowledgeHref={legalKnowledgeHref(detail.id, listInput)} draftOpen={draftOpen} onDraftOpenChange={setDraftOpen} saving={busy || refreshing} />
              </div>
              <PendingActions actions={caseItem.pendingActions} documentsHref={documentsHref}
                evidenceHref={legalCaseHref(detail.id, "evidence", listInput)} onOpenDraft={() => setDraftOpen(true)} />
            </div>
            <div id="case-progress-actions" className="scroll-mt-24"><CaseProgressActions caseId={detail.id} onSaved={onSaved} /></div>
          </div>
        ) : null}
        {activeTab === "testimony" ? <LawyerCaseTestimony caseId={detail.id} onEvidence={() => setActiveTab("evidence")} /> : null}
        {activeTab === "timeline" ? <LawyerCaseTimeline caseItem={caseItem} /> : null}
        {activeTab === "evidence" ? (
          <div className="grid min-w-0 gap-3">
            <Link href={`${safetyHref}#safety-assessment`} className="inline-flex min-h-9 w-fit items-center rounded-sm text-sm font-semibold text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Evidence and risk assessment</Link>
            <LawyerCaseEvidence caseId={detail.id} />
          </div>
        ) : null}
        {activeTab === "messages" ? (
          <Card className="border-border p-5 shadow-none ring-0 sm:p-7">
            <h2 className="dashboard-type-card-title font-heading font-bold">Case conversation</h2>
            <CaseConversation caseId={detail.id} viewerId={detail.viewer_id} initialThread={detail.communication} />
          </Card>
        ) : null}
        {activeTab === "documents" ? (
          <div className="grid min-w-0 gap-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <h2 className="dashboard-type-card-title font-heading font-bold">Documents</h2>
              <Link href={`${safetyHref}#legal-name-sharing`} className="inline-flex min-h-9 items-center rounded-sm text-sm font-semibold text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Check legal-name sharing</Link>
            </div>
            <LawyerCaseDocuments caseId={detail.id} caseNumber={caseItem.caseNumber} status={detail.case.status} onReviewSaved={onSaved} />
          </div>
        ) : null}
        {activeTab === "safety" ? (
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="grid min-w-0 gap-4">
              <SurvivorIntakePanel caseId={detail.id} />
              <div id="legal-name-sharing" className="scroll-mt-24">
                <LegalNameSharing caseId={detail.id} audience="lawyer" onMessages={() => setActiveTab("messages")} />
              </div>
            </div>
            <div id="safety-assessment" className="min-w-0 scroll-mt-24"><FrameworkAssessment caseId={detail.id} /></div>
          </div>
        ) : null}
      </div>
    </motion.section>
  );
}
