"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, FileText, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CaseChronology } from "@/components/cases/case-chronology";
import { CaseProgressActions } from "@/components/cases/case-progress-actions";
import { CaseStoryEditor } from "@/components/cases/case-story-editor";
import { FrameworkAssessment } from "@/components/cases/framework-assessment";
import { StaffUrgentSafetyAlert, SurvivorIntakePanel } from "@/components/cases/survivor-intake";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { summaryStatusText } from "@/features/cases/narrative";
import { useCaseIntake } from "@/features/intake/queries";
import { useStaffLawyers } from "@/features/lawyer-profile/queries";
import type { CaseOptions, CaseRecord } from "@/features/organisation-cases/schemas";
import { browserApiRequest } from "@/lib/api/browser";
import { formatCaseSubmission } from "@/lib/case-submission-date";
import { caseIssue, PriorityBadge, StatusBadge } from "./case-display";
import { CaseWorkflowControls } from "./case-workflow-controls";
import { organisationEntrance } from "./motion-config";
import { ReportOpened } from "./report-opened";


type CaseActivity = {
  id: string;
  title: string;
  description: string;
  time: string;
  icon: typeof FileText;
};

type OrganisationCase = {
  id: string;
  caseNo: string;
  record: CaseRecord;
  alias: string;
  issue: string;
  summary: string;
  submittedAt: string | null;
  lawyer: string;
  status: CaseRecord["status_label"];
  priority: "High" | "Medium" | "Low" | "Not reviewed";
  evidenceCount: number;
  testimonyReceived: boolean;
  latestUpdate: string;
  activities: CaseActivity[];
};

function caseForView(record: CaseRecord): OrganisationCase {
  return {
    id: record.id, caseNo: record.case_no, record, alias: record.alias,
    issue: caseIssue(record),
    summary: record.summary_status === "ready" && record.summary_origin === "assessment" && record.summary
      ? `AI draft: ${record.summary}`
      : summaryStatusText(record.summary_status),
    submittedAt: record.submitted_at, lawyer: record.lawyer ?? "Unassigned", status: record.status_label,
    priority: record.priority ?? "Not reviewed", evidenceCount: record.evidence_count,
    testimonyReceived: record.testimony_received, latestUpdate: record.latest_update.title,
    activities: record.activities.map((item, index) => ({ id: `${record.id}:${item.at}:${index}`, title: item.title, description: item.description, time: formatCaseSubmission(item.at).detail, icon: FileText })),
  };
}

function progressIndex(caseItem: OrganisationCase) {
  if (caseItem.status === "New") return caseItem.lawyer === "Unassigned" ? 0 : 1;
  if (caseItem.status === "Assigned") return 1;
  if (caseItem.status === "In progress") return 2;
  if (caseItem.status === "Court ready") return 3;
  return 4;
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof CalendarDays; label: string; value: string }) {
  return (
    <div className="grid grid-cols-[36px_minmax(0,1fr)] items-center gap-2.5">
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary">
        <Icon className="size-[18px]" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <dt className="dashboard-type-meta text-organisation-muted">{label}</dt>
        <dd className="dashboard-type-data mt-0.5 font-medium leading-5 text-organisation-ink">{value}</dd>
      </div>
    </div>
  );
}

function CaseProgress({ caseItem }: { caseItem: OrganisationCase }) {
  const currentIndex = progressIndex(caseItem);
  const displayLabels = ["Submitted", "Assigned", "In progress", "Court ready", "Closed"];

  return (
    <section aria-labelledby="case-progress-title" className="rounded-[10px] border border-organisation-line bg-organisation-surface px-4 py-3.5">
      <h3 id="case-progress-title" className="dashboard-type-section-title font-heading font-bold tracking-[-0.02em] text-organisation-ink">Case progress</h3>
      <ol className="mt-3 grid grid-cols-5">
        {displayLabels.map((label, index) => {
          const complete = (index === 0 && Boolean(caseItem.submittedAt)) || (index === 1 && Boolean(caseItem.record.assigned_lawyer_id)) || (caseItem.status === "Closed" && index === currentIndex);
          const current = index === currentIndex && index > 0 && caseItem.status !== "Closed";
          return (
            <li key={label} className="relative flex min-w-0 flex-col items-center text-center">
              {index > 0 ? <span aria-hidden="true" className={`absolute right-1/2 top-[13px] h-0.5 w-full ${index <= currentIndex ? "bg-brand-interactive" : "bg-organisation-line"}`} /> : null}
              <span className={`relative z-10 flex size-[26px] items-center justify-center rounded-full border-2 ${complete || current ? "border-brand-interactive bg-brand-interactive text-white" : "border-slate-400 bg-white text-transparent"}`}>
                {complete ? <Check aria-hidden="true" className="size-4" strokeWidth={2.5} /> : current ? <span aria-hidden="true" className="size-2 rounded-full bg-white" /> : <span className="sr-only">No recorded completion</span>}
              </span>
              <span className={`dashboard-type-meta mt-1.5 px-0.5 leading-4 ${complete || current ? "font-semibold text-organisation-ink" : "text-organisation-muted"}`}>{label}</span>
              {index === 0 ? <time dateTime={caseItem.submittedAt ?? undefined} className="dashboard-type-meta mt-0.5 text-organisation-muted">{formatCaseSubmission(caseItem.submittedAt).date}</time> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function CaseAssignment({ caseItem, options, onSaved }: { caseItem: OrganisationCase; options: CaseOptions; onSaved: () => void }) {
  const [selection, setLawyerChoice] = useState<string>();
  const lawyerChoice = selection ?? caseItem.record.assigned_lawyer_id ?? "";
  const directory = useStaffLawyers(undefined, null);
  const eligibleLawyers = directory.error ? [] : directory.data
    ? directory.data.filter((lawyer) => lawyer.profile.status === "verified")
    : options.lawyers;
  const [assignmentMessage, setAssignmentMessage] = useState("");
  const [assigning, setAssigning] = useState(false);
  const assignmentLocked = caseItem.status === "Closed" || caseItem.status === "Court ready";

  return (
    <section aria-label="Lawyer assignment" className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5">
      <form
          className="space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!lawyerChoice) {
              setAssignmentMessage("Choose a lawyer before assigning this case.");
              return;
            }
            setAssigning(true); setAssignmentMessage("");
            try {
              await browserApiRequest(`/api/organisation/cases/${caseItem.id}/assignment`, {
                method: "PUT",
                body: JSON.stringify({ lawyer_id: lawyerChoice, expected_lawyer_id: caseItem.record.assigned_lawyer_id }),
              });
              setLawyerChoice(undefined);
              setAssignmentMessage("Lawyer assigned.");
              onSaved();
            }
            catch (error) { setAssignmentMessage(error instanceof Error ? error.message : "Assignment failed. Please try again."); }
            finally { setAssigning(false); }
          }}
        >
          <label htmlFor="case-lawyer" className="dashboard-type-body font-heading font-bold text-organisation-ink">Assign lawyer</label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <select
                id="case-lawyer"
                disabled={assigning || assignmentLocked || !caseItem.record.lawyer_sharing_allowed || !caseItem.record.consent_recorded}
                value={lawyerChoice}
                onChange={(event) => {
                  setLawyerChoice(event.target.value);
                  setAssignmentMessage("");
                }}
                className="dashboard-type-data h-10 w-full appearance-none rounded-md border border-organisation-line bg-organisation-surface px-3 pr-9 text-organisation-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Select a lawyer</option>
                {caseItem.record.assigned_lawyer_id && !eligibleLawyers.some(lawyer => lawyer.id === caseItem.record.assigned_lawyer_id) ? <option disabled value={caseItem.record.assigned_lawyer_id}>{caseItem.record.lawyer || "Current lawyer"} (eligibility unavailable)</option> : null}
                {eligibleLawyers.map((lawyer) => <option key={lawyer.id} value={lawyer.id}>{lawyer.name}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-organisation-muted" />
            </div>
            <Button type="submit" loading={assigning} disabled={assigning || !eligibleLawyers.some(lawyer => lawyer.id === lawyerChoice) || assignmentLocked || !caseItem.record.lawyer_sharing_allowed || !caseItem.record.consent_recorded} className="min-h-10 shrink-0 bg-brand-primary-dark px-4 text-white hover:bg-brand-primary">Assign lawyer</Button>
          </div>
          {!caseItem.record.lawyer_sharing_allowed || !caseItem.record.consent_recorded ? <p className="mt-2 text-sm text-organisation-muted">Recorded consent and survivor-approved lawyer sharing are required.</p> : null}
          {directory.error ? <p role="alert" className="mt-2 text-sm text-destructive">Lawyer eligibility could not be refreshed. <button type="button" className="underline" onClick={() => void directory.refetch()}>Try again</button></p> : !eligibleLawyers.length ? <p className="mt-2 text-sm text-organisation-muted">No verified lawyers are available. Lawyers must complete their profiles before assignment.</p> : null}
          {assignmentMessage ? <p role="status" className="dashboard-type-meta mt-2 text-organisation-muted">{assignmentMessage}</p> : null}
        </form>
    </section>
  );
}

function CaseActivitySection({ activities }: { activities: CaseActivity[] }) {
  const [showAllActivity, setShowAllActivity] = useState(false);
  const visibleActivity = showAllActivity ? activities : activities.slice(0, 2);
  return (
      <section id="case-activity" aria-labelledby="case-activity-title" className="rounded-[10px] border border-organisation-line bg-organisation-surface p-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="case-activity-title" className="dashboard-type-section-title font-heading font-bold tracking-[-0.02em] text-organisation-ink">Recent activity</h3>
          {activities.length > 2 ? (
            <button type="button" onClick={() => setShowAllActivity((expanded) => !expanded)} className="dashboard-type-meta inline-flex min-h-9 items-center gap-1 rounded-md px-2 font-medium text-brand-interactive outline-none hover:text-brand-primary-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              {showAllActivity ? "Show less" : "View all"}
              {showAllActivity ? null : <ArrowRight aria-hidden="true" className="size-4" />}
            </button>
          ) : null}
        </div>
        {!visibleActivity.length ? <p className="text-sm text-organisation-muted">No case activity recorded.</p> : null}
        <ol>
          {visibleActivity.map(({ id, title, description, time, icon: Icon }) => (
            <li key={id} className="grid grid-cols-[36px_minmax(0,1fr)] gap-2.5 border-b border-organisation-line py-2.5 last:border-b-0 last:pb-0">
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand-blue-surface text-brand-primary"><Icon className="size-[18px]" strokeWidth={1.8} /></span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <p className="dashboard-type-data font-semibold text-organisation-ink">{title}</p>
                  <time className="dashboard-type-meta shrink-0 text-organisation-muted">{time}</time>
                </div>
                <p className="dashboard-type-meta mt-0.5 leading-5 text-organisation-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
  );
}

export function OrganisationCaseDetail({ record, options, backHref }: { record: CaseRecord; options: CaseOptions; backHref: string }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [assessmentVisited, setAssessmentVisited] = useState(false);
  const { query: safety } = useCaseIntake(record.id);
  const caseItem = caseForView(record);
  const submitted = formatCaseSubmission(caseItem.submittedAt);
  const refresh = () => router.refresh();

  return (
    <motion.article
      {...organisationEntrance("content", 0, reducedMotion)}
      className="dashboard-typography mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      aria-labelledby="selected-case-title"
    >
      <Link href={backHref} className={buttonVariants({ variant: "soft-outline" })}>
        <ArrowLeft aria-hidden="true" data-icon="inline-start" /> Back to Cases
      </Link>
      {record.status === "submitted" ? <ReportOpened key={record.id} caseId={record.id} /> : null}
      <header className="mb-5 mt-5 space-y-3 rounded-xl border border-organisation-line bg-organisation-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 id="selected-case-title" className="dashboard-type-page-title break-words font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">
              Case {caseItem.caseNo}
            </h1>
            <p className="dashboard-type-data mt-1 break-words text-organisation-muted">
              {caseItem.alias} · {caseItem.submittedAt ? <>Submitted <time dateTime={caseItem.submittedAt}>{submitted.detail}</time></> : "Submission date unavailable"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={caseItem.status} />
            <PriorityBadge priority={caseItem.priority} />
          </div>
        </div>
        {safety.data?.safety_review_requested ? <StaffUrgentSafetyAlert /> : null}
        {safety.isError ? (
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-organisation-muted">
            <p>Safety and contact preferences are unavailable.</p>
            <Button type="button" variant="soft-outline" size="sm" onClick={() => void safety.refetch()}>Retry safety check</Button>
          </div>
        ) : null}
      </header>

      <Tabs defaultValue="overview" onValueChange={(value) => { if (value === "assessment") setAssessmentVisited(true); }} className="gap-4">
        <TabsList aria-label="Case sections" className="max-w-full flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="report">Report</TabsTrigger>
          <TabsTrigger value="assessment">Assessment &amp; documents</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" keepMounted>
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
              <section aria-labelledby="summary-title" className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5">
                <h2 id="summary-title" className="dashboard-type-section-title font-heading font-bold text-organisation-ink">Case summary</h2>
                <p className="dashboard-type-label mt-1 font-medium text-organisation-muted">{caseItem.issue}</p>
                <p className="dashboard-type-data mt-3 whitespace-pre-wrap break-words leading-relaxed text-organisation-ink">{caseItem.summary}</p>
              </section>
              <SurvivorIntakePanel caseId={record.id} showUrgentAlert={false} />
              <CaseActivitySection activities={caseItem.activities} />
            </div>
            <div className="min-w-0 space-y-4">
              <CaseAssignment caseItem={caseItem} options={options} onSaved={refresh} />
              <CaseProgress caseItem={caseItem} />
              <CaseProgressActions caseId={record.id} />
              <section aria-labelledby="case-details-title" className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5">
                <h2 id="case-details-title" className="dashboard-type-section-title mb-3 font-heading font-bold text-organisation-ink">Case details</h2>
                <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                  <DetailItem icon={CalendarDays} label="Report submitted" value={submitted.detail} />
                  <DetailItem icon={UserRound} label="Survivor (alias)" value={caseItem.alias} />
                  <DetailItem icon={Clock3} label="Latest update" value={`${caseItem.latestUpdate} · ${formatCaseSubmission(record.latest_update.at).detail}`} />
                </dl>
              </section>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="report" className="space-y-4">
          <section aria-label="Report contents" className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5">
            <h2 className="dashboard-type-section-title mb-3 font-heading font-bold text-organisation-ink">Report contents</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem icon={FileText} label="Evidence items" value={`${caseItem.evidenceCount} ${caseItem.evidenceCount === 1 ? "item" : "items"}`} />
              <DetailItem icon={FileText} label="Testimony received" value={caseItem.testimonyReceived ? "Yes" : "No"} />
            </dl>
          </section>
          <div className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5"><CaseStoryEditor caseId={record.id} readOnly showCurrent /></div>
          <div className="rounded-xl border border-organisation-line bg-organisation-surface p-4 sm:p-5"><CaseChronology caseId={record.id} readOnly /></div>
        </TabsContent>
        <TabsContent value="assessment" keepMounted={assessmentVisited}>
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <FrameworkAssessment caseId={record.id} onSaved={refresh} />
            <CaseWorkflowControls key={record.updated_at} record={record} options={options} onSaved={refresh} />
          </div>
        </TabsContent>
      </Tabs>
    </motion.article>
  );
}
