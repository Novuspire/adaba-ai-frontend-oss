"use client";

import Link from "next/link";
import { caseDetailHref } from "@/features/organisation-cases/paths";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BriefcaseBusiness, ChevronRight, FileText, Mail, MapPin, Search, UserRound, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewIndicator, isRecentItem, newItemHighlight } from "@/components/ui/new-indicator";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { profileFields, type LawyerMember } from "@/features/lawyer-profile/schemas";
import { useStaffLawyers } from "@/features/lawyer-profile/queries";
import { organisationEntrance } from "./motion-config";

type Filter = "all" | "verified" | "unverified" | "assigned";
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All lawyers" }, { id: "verified", label: "Verified" },
  { id: "unverified", label: "Unverified" }, { id: "assigned", label: "Assigned" },
];
const caseStatus: Record<string, string> = {
  submitted: "Submitted", under_review: "Under review", lawyer_assigned: "Lawyer assigned",
  evidence_verified: "Evidence verified", court_ready: "Court ready", closed: "Closed",
};
function activeCases(lawyer: LawyerMember) { return lawyer.assigned_cases.filter((item) => item.status !== "closed").length; }
function matches(lawyer: LawyerMember, filter: Filter) {
  return filter === "all" || (filter === "assigned" ? activeCases(lawyer) > 0 : lawyer.profile.status === filter);
}
function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join(""); }
function VerificationBadge({ lawyer }: { lawyer: LawyerMember }) {
  return <span className={`dashboard-type-meta inline-flex min-h-7 items-center rounded-full px-2.5 font-semibold ${lawyer.profile.status === "verified" ? "bg-organisation-mint text-organisation-mint-ink" : "bg-brand-warm-surface text-brand-gold-ink"}`}>
    {lawyer.profile.status === "verified" ? "Verified" : "Unverified"}
  </span>;
}

export function OrganisationLawyersSection({ initialLawyers, initialError }: { initialLawyers: LawyerMember[]; initialError: string | null }) {
  const query = useStaffLawyers(initialLawyers, initialError);
  const reducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const denied = query.error instanceof ApiError && [401, 403].includes(query.error.status);
  const lawyers = denied ? [] : query.data ?? [];
  const error = query.error?.message ?? (!query.data ? initialError : null);
  const visible = lawyers.filter((lawyer) => matches(lawyer, filter) &&
    [lawyer.name, lawyer.email, ...profileFields.map((field) => lawyer.profile[field.name])].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const selected = visible.find((lawyer) => lawyer.id === selectedId) ?? visible[0];
  const stats = [
    { label: "Lawyers", value: lawyers.length, icon: UsersRound, filter: "all" as const },
    { label: "Verified for assignment", value: lawyers.filter((lawyer) => lawyer.profile.status === "verified").length, icon: UserRound, filter: "verified" as const },
    { label: "Active case assignments", value: lawyers.reduce((total, lawyer) => total + activeCases(lawyer), 0), icon: BriefcaseBusiness, filter: "assigned" as const },
  ];
  return <div className="dashboard-typography mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7 xl:px-8">
    <motion.div {...organisationEntrance("content", 0.06, reducedMotion)}>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">Lawyers</h1>
          <p className="dashboard-type-body mt-1.5 leading-6 text-organisation-muted">Manage partner lawyers, review profiles, and oversee case assignments.</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft-outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh profiles</Button>
          <Button nativeButton={false} render={<Link href="/organisation/team" />}><UserRound aria-hidden="true" className="size-4" />Invite lawyer</Button>
        </div>
      </header>
      {error ? <p role="alert" className="mb-4 rounded-lg border border-destructive p-4 text-destructive">{error} Try refreshing profiles.</p> : null}
      <section aria-label="Lawyer summary" className="mb-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon, filter: next }) => <button key={label} type="button" onClick={() => setFilter(next)} className="flex min-h-24 items-center gap-4 rounded-[10px] border border-organisation-line bg-organisation-surface px-5 py-4 text-left hover:bg-brand-blue-surface focus-visible:outline-2 focus-visible:outline-ring">
          <Icon aria-hidden="true" className="size-6 shrink-0 text-brand-primary" />
          <span className="min-w-0 flex-1"><span className="dashboard-type-metric block font-heading font-bold text-organisation-ink">{denied ? "—" : value}</span><span className="dashboard-type-label text-organisation-muted">{label}</span></span><ChevronRight aria-hidden="true" className="size-5 text-brand-primary" />
        </button>)}
      </section>
      <div className="grid items-start gap-3.5 xl:grid-cols-[minmax(360px,.9fr)_minmax(0,1.1fr)] xl:gap-4">
        <section aria-label="Lawyer directory" className="min-w-0 rounded-[10px] border border-organisation-line bg-organisation-surface p-4">
          <label className="relative mb-3 block"><span className="sr-only">Search lawyer profiles</span><Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-organisation-muted" /><Input type="search" placeholder="Search lawyer profiles..." value={search} onChange={(event) => setSearch(event.target.value)} className="h-11 pl-9" /></label>
          <div role="group" aria-label="Filter lawyers" className="mb-3 flex flex-wrap gap-2">
            {filters.map(({ id, label }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`dashboard-type-meta min-h-10 rounded-full border px-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring ${filter === id ? "border-brand-primary bg-brand-blue-surface text-brand-primary" : "border-organisation-line text-organisation-muted hover:bg-organisation-canvas"}`}>{label} ({lawyers.filter((lawyer) => matches(lawyer, id)).length})</button>)}
          </div>
          <ul aria-label="Lawyers" className="max-h-[680px] overflow-y-auto">
            {visible.map((lawyer) => <li key={lawyer.id} className="border-b border-organisation-line last:border-0">
              <button type="button" aria-pressed={selected?.id === lawyer.id} onClick={() => setSelectedId(lawyer.id)} className={`flex min-h-24 w-full items-center gap-3 rounded-md px-2 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring ${selected?.id === lawyer.id ? "bg-brand-blue-surface" : isRecentItem(lawyer.registered_at) ? `${newItemHighlight} hover:bg-brand-blue-surface` : "hover:bg-organisation-canvas"}`}>
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-blue-surface font-heading font-semibold text-brand-primary">{initials(lawyer.name)}</span>
                <span className="min-w-0 flex-1"><span className="dashboard-type-data block break-words font-heading font-bold text-organisation-ink">{lawyer.name} {isRecentItem(lawyer.registered_at) ? <NewIndicator title="Registered within the last 7 days" className="ml-1" /> : null}</span><span className="dashboard-type-meta mt-1 block text-organisation-muted">{[lawyer.profile.professional_title, lawyer.profile.city, lawyer.profile.country].filter(Boolean).join(" · ") || "Profile not completed"}</span><span className="dashboard-type-meta mt-1 block text-organisation-muted">{activeCases(lawyer)} active {activeCases(lawyer) === 1 ? "case" : "cases"}</span></span>
                <VerificationBadge lawyer={lawyer} /><ChevronRight aria-hidden="true" className="size-4 shrink-0 text-brand-primary" />
              </button>
            </li>)}
            {!visible.length ? <li className="dashboard-type-body px-4 py-10 text-center text-organisation-muted">{error ? "Lawyer profiles are unavailable." : query.isPending ? "Loading lawyer profiles…" : lawyers.length ? "No lawyers match these filters." : "Lawyers will appear after registering or accepting an invitation."}</li> : null}
          </ul>
        </section>
        {selected ? <section aria-labelledby="lawyer-profile-title" className="min-w-0 rounded-[10px] border border-organisation-line bg-organisation-surface p-4 sm:p-5">
          <header className="flex flex-wrap items-start gap-3"><span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-blue-surface font-heading text-xl font-bold text-brand-primary">{initials(selected.name)}</span><div className="min-w-0 flex-1"><h2 id="lawyer-profile-title" className="dashboard-type-section-title break-words font-heading font-bold text-organisation-ink">{selected.name}</h2><p className="dashboard-type-data mt-1 text-organisation-muted">{selected.profile.professional_title || "Professional title not provided"}</p></div><VerificationBadge lawyer={selected} /></header>
          <div className="mt-4 space-y-2 text-organisation-muted"><a href={`mailto:${selected.email}`} className="flex items-center gap-2 break-all text-sm underline underline-offset-4"><Mail aria-hidden="true" className="size-4 shrink-0" />{selected.email}</a><p className="flex items-center gap-2 text-sm"><MapPin aria-hidden="true" className="size-4 shrink-0" />{[selected.profile.city, selected.profile.country].filter(Boolean).join(", ") || "Location not provided"}</p></div>
          <div className={`mt-4 rounded-lg p-3 text-sm ${selected.profile.status === "verified" ? "bg-organisation-mint text-organisation-mint-ink" : "bg-brand-warm-surface text-brand-gold-ink"}`}>
            {selected.profile.status === "verified" ? "Profile complete. Eligible for case assignments." : "This lawyer must complete all six profile fields before receiving new case assignments."} Verification is based on profile completion.
          </div>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">{profileFields.map((field) => <div key={field.name}><dt className="text-organisation-muted">{field.label}</dt><dd className="mt-1 break-words font-medium text-organisation-ink">{selected.profile[field.name] || "Not provided"}</dd></div>)}<div><dt className="text-organisation-muted">Years of experience (approx.)</dt><dd className="mt-1 font-medium text-organisation-ink">{selected.profile.years_of_experience != null ? `${selected.profile.years_of_experience} years` : "Not provided"}</dd></div></dl>
          <section aria-labelledby="assigned-cases-title" className="mt-5 border-t border-organisation-line pt-4"><h3 id="assigned-cases-title" className="dashboard-type-body mb-3 font-heading font-bold text-organisation-ink">Assigned Cases ({selected.assigned_cases.length})</h3>
            {selected.assigned_cases.length ? <div className="overflow-x-auto"><table className="w-full min-w-[380px] text-left text-sm"><thead><tr className="border-b border-organisation-line text-organisation-muted"><th className="p-2 font-medium">Case ID</th><th className="p-2 font-medium">Survivor alias</th><th className="p-2 font-medium">Status</th></tr></thead><tbody>{selected.assigned_cases.map((item) => <tr key={item.id} className="border-b border-organisation-line last:border-0"><td className="p-2"><Link className="font-semibold text-brand-primary underline underline-offset-4" href={caseDetailHref(item.id)}>{item.case_no}</Link></td><td className="p-2 text-organisation-ink">{item.alias || "Not recorded"}</td><td className="p-2 text-organisation-muted">{caseStatus[item.status] ?? item.status}</td></tr>)}</tbody></table></div> : <p className="rounded-lg border border-organisation-line p-4 text-sm text-organisation-muted">No cases are currently assigned to this lawyer.</p>}
          </section>
          <div className="mt-5 flex flex-wrap gap-2">
            {selected.profile.status === "verified" ? <Button nativeButton={false} render={<Link href="/organisation/cases?filter=unassigned" />}><FileText aria-hidden="true" className="size-4" />Assign case<ArrowRight aria-hidden="true" className="size-4" /></Button> : <Button disabled>Complete profile before assignment</Button>}
            {selected.assigned_cases.length ? <Button nativeButton={false} render={<Link href={caseDetailHref(selected.assigned_cases[0].id)} />} variant="soft-outline">Manage assignments</Button> : null}
          </div>
        </section> : <section className="flex min-h-64 items-center justify-center rounded-[10px] border border-organisation-line bg-organisation-surface p-6 text-center"><p className="dashboard-type-body text-organisation-muted">Choose a lawyer to see their profile and assignments.</p></section>}
      </div>
    </motion.div>
  </div>;
}
