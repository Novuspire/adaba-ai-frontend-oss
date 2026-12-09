import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";

import { legalCaseHref, legalKnowledgeHref, type LegalCasesInput } from "@/features/legal-workspace/navigation";
import type { LegalDetail, LegalPage } from "@/features/legal-workspace/schemas";
import { getCaseLegalSources, getCaseResearchSources } from "@/features/legal-workspace/sources";

const panelClass = "rounded-xl border border-border bg-card";
const linkClass = "inline-flex min-h-10 w-fit items-center gap-2 rounded-sm font-semibold text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";

function listHref(offset: number) {
  return offset > 0 ? `/legal/knowledge?offset=${offset}` : "/legal/knowledge";
}

export function KnowledgeCaseList({ page, error }: { page: LegalPage | null; error: string | null }) {
  return (
    <div className="space-y-3">
      <h2 className="dashboard-type-card-title font-heading font-bold">Assigned cases</h2>
      {error ? (
        <div role="alert" className={`${panelClass} p-5 text-sm`}>
          <p>We couldn’t load your assigned cases.</p>
          <Link href="/legal/knowledge" className={linkClass}>Try again</Link>
        </div>
      ) : page?.items.length ? (
        <ul className={`${panelClass} divide-y divide-border`}>
          {page.items.map((item) => (
            <li key={item.id}>
              <Link href={legalKnowledgeHref(item.id)} prefetch={false} className="flex min-h-12 items-center justify-between gap-4 px-4 py-3.5 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-heading font-semibold text-brand-primary">Case #{item.case_no}</span>
                  <span className="wrap-anywhere text-muted-foreground">{item.reviewed_issue ?? item.issue_type ?? item.suggested_issue ?? "Classification pending"}</span>
                </span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-brand-primary" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${panelClass} p-5 text-sm text-muted-foreground`}>You have no assigned cases to open here.</p>
      )}
      {page && (page.offset > 0 || page.offset + page.limit < page.total) ? (
        <nav aria-label="Knowledge Hub case pages" className="flex flex-wrap justify-between gap-3 text-sm">
          {page.offset > 0 ? <Link href={listHref(Math.max(0, page.offset - page.limit))} className={linkClass}>Previous page</Link> : <span />}
          {page.offset + page.limit < page.total ? <Link href={listHref(page.offset + page.limit)} className={linkClass}>Next page</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}

export function KnowledgeCaseSources({ detail, listInput }: { detail: LegalDetail; listInput: LegalCasesInput }) {
  const sources = getCaseLegalSources(detail);
  const research = getCaseResearchSources(detail, sources);
  const researchDocuments = new Map<string, typeof research>();
  for (const passage of research) {
    const key = JSON.stringify([passage.title, passage.version]);
    const passages = researchDocuments.get(key) ?? [];
    passages.push(passage);
    researchDocuments.set(key, passages);
  }
  const reviewed = detail.reviews.case_summary?.reviewed_violations != null;
  const pending = detail.assessment.status === "queued" || detail.assessment.status === "processing";
  const humanReview = detail.case.summary_status === "human_review_only";
  const hasReportedConduct = Boolean(detail.assessment.assessment?.result.reported_conduct?.length);
  const emptyMessage = pending ? "The assessment is still being prepared." : reviewed
    ? "No legal sources were selected in the classification review."
    : humanReview
      ? "This case was submitted for human review only. There are no AI citations."
      : hasReportedConduct
        ? "The assessment flagged reported conduct that still needs legal research. There are no source-backed classifications to cite."
        : "No legal sources have been cited for this case yet.";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-border text-sm">
        <Link href={`${legalCaseHref(detail.id, "overview", listInput)}#case-analysis`} className={linkClass}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to case assessment
        </Link>
        <Link href="/legal/knowledge" className={linkClass}>Choose a case</Link>
      </div>
      <div>
        <h2 className="font-heading text-xl font-semibold text-foreground">Legal sources for case #{detail.case.case_no}</h2>
        {sources.length > 0 ? <p className="mt-1 text-sm text-muted-foreground">{reviewed ? "Sources selected in the classification review." : "Sources cited in the draft assessment."}</p> : null}
      </div>
      {sources.length > 0 ? (
        <ul className={`${panelClass} divide-y divide-border`}>
          {sources.map((source) => (
            <li key={source.anchor}>
              <article id={source.anchor} tabIndex={-1} className="scroll-mt-24 rounded-lg p-4 target:bg-brand-blue-surface/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:p-5">
                <h3 className="flex items-start gap-2 font-heading text-base font-semibold text-brand-primary-dark">
                  <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{source.title}</span>
                </h3>
                <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs leading-relaxed">
                  {source.version ? <div className="min-w-0"><dt className="inline text-muted-foreground">Version </dt><dd className="inline wrap-anywhere font-semibold">{source.version}</dd></div> : null}
                  <div className="min-w-0"><dt className="inline text-muted-foreground">Classification </dt><dd className="inline wrap-anywhere font-semibold">{source.classifications.join(" · ")}</dd></div>
                </dl>
                {source.passages.map((passage) => (
                  <blockquote key={passage} className="mt-3 max-w-[75ch] whitespace-pre-wrap wrap-anywhere text-sm leading-6 text-foreground">{passage}</blockquote>
                ))}
              </article>
            </li>
          ))}
        </ul>
      ) : <p className={`${panelClass} p-5 text-sm text-muted-foreground`}>{emptyMessage}</p>}
      {research.length ? (
        <section className="space-y-3" aria-labelledby="research-passages-heading">
          <h3 id="research-passages-heading" className="dashboard-type-card-title font-heading font-bold">Retrieved for research</h3>
          <ul className={`${panelClass} divide-y divide-border`}>
            {Array.from(researchDocuments, ([key, [first, ...additional]]) => (
              <li key={key} className="px-4 sm:px-5">
                <details>
                  <summary className="min-h-11 cursor-pointer wrap-anywhere rounded-sm py-3 text-sm font-semibold text-brand-primary-dark focus-visible:outline-2 focus-visible:outline-ring">
                    {first.title}{additional.length ? <>{" "}<span className="ml-2 whitespace-nowrap text-xs font-normal text-muted-foreground">{additional.length + 1} passages</span></> : null}
                  </summary>
                  {first.version ? <p className="text-xs text-muted-foreground">{first.version}</p> : null}
                  <div className="grid max-w-[75ch] gap-3 pb-4 pt-2">
                    {[first, ...additional].map((source) => (
                      <blockquote key={source.anchor} className="whitespace-pre-wrap wrap-anywhere text-sm leading-6">{source.passage}</blockquote>
                    ))}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
