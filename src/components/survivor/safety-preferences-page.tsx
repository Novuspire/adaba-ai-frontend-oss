"use client";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SurvivorIntakePanel } from "@/components/cases/survivor-intake";
import { buttonVariants } from "@/components/ui/button";

type CaseChoice = { id: string; case_no: string; status: string };
export function SafetyPreferencesPage({ cases, initialCaseId }: { cases: CaseChoice[]; initialCaseId?: string }) {
  const [selected, setSelected] = useState(initialCaseId ?? cases[0]?.id ?? "");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);
  return <div className="mx-auto w-full max-w-3xl space-y-6 px-5 py-8 sm:px-8">
    <Link href="/survivor/dashboard" onClick={event => { if (dirty && !window.confirm("Leave without saving your changes?")) event.preventDefault(); }} className={buttonVariants({ variant: "soft-outline" })}>
      <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
      Back to dashboard
    </Link>
    <div><h1 className="font-heading text-3xl font-bold text-brand-primary">Safety and contact</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Save what you want to share. You can come back to update it.</p></div>
    {cases.length ? <>
      <div className="grid max-w-lg items-center gap-x-4 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)]"><label htmlFor="safety-case" className="block text-sm font-semibold">Your report</label><select id="safety-case" className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" value={selected} onChange={event => { if (!dirty || window.confirm("Switch reports without saving your changes?")) { setDirty(false); setSelected(event.target.value); } }}>
        {cases.map(item => <option key={item.id} value={item.id}>Case #{item.case_no} · {item.status.replaceAll("_", " ")}</option>)}
      </select></div>
      <SurvivorIntakePanel key={selected} caseId={selected} owner onDirtyChange={setDirty} />
    </> : <div className="space-y-4 rounded-xl border bg-card p-5"><p className="text-sm">Start a report to save preferences for that case.</p><Link href="/survivor/reports/new" className={buttonVariants()}>Start a report</Link></div>}
  </div>;
}
