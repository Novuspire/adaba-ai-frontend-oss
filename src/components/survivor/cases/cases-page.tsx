"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";

import { CaseList } from "@/components/survivor/cases/case-list";
import { CasesEmptyState } from "@/components/survivor/cases/cases-empty-state";
import { CaseSummary } from "@/components/survivor/cases/case-summary";
import type { CaseFilter, CaseListItem } from "@/components/survivor/cases/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const filters: { value: CaseFilter; label: string }[] = [{ value: "all", label: "All" }, { value: "active", label: "Active" }, { value: "attention", label: "Needs attention" }, { value: "closed", label: "Closed" }];

export function CasesPage({ initialCases }: { initialCases: CaseListItem[] }) {
  const [filter, setFilter] = useState<CaseFilter>("all");
  const [query, setQuery] = useState("");
  const reducedMotion = useReducedMotion();
  const visibleCases = useMemo(() => initialCases.filter((item) => {
    const matchesQuery = item.caseNumber.toLowerCase().includes(query.trim().toLowerCase());
    const matchesFilter = filter === "all" || (filter === "active" && item.status !== "closed" && item.status !== "draft") || (filter === "attention" && item.status === "action_needed") || (filter === "closed" && item.status === "closed");
    return matchesQuery && matchesFilter;
  }), [filter, initialCases, query]);
  const entrance = { initial: reducedMotion ? { opacity: 0.75 } : { opacity: 0.01, transform: "translate3d(0, 10px, 0)" }, animate: { opacity: 1, transform: "translate3d(0, 0, 0)" }, transition: { duration: reducedMotion ? 0.15 : 0.24, ease: [0.23, 1, 0.32, 1] as const } };

  return <div className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
    <motion.h1 {...entrance} className="text-3xl font-bold tracking-[-0.03em] text-brand-primary md:text-[42px]">My Cases</motion.h1>
    <motion.div {...entrance} transition={{ ...entrance.transition, delay: reducedMotion ? 0 : 0.06 }} className="mt-6"><CaseSummary cases={initialCases} /></motion.div>
    <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label="Filter cases" className="flex flex-wrap gap-2">{filters.map((item) => <Button key={item.value} type="button" size="sm" variant={filter === item.value ? "outline" : "secondary"} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} className="font-medium">{item.label}</Button>)}</div>
      <label className="relative w-full lg:max-w-sm"><span className="sr-only">Search case ID</span><MagnifyingGlassIcon aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search case ID" className="pl-10" /></label>
    </div>
    <motion.div {...entrance} transition={{ ...entrance.transition, delay: reducedMotion ? 0 : 0.12 }} className="mt-7">{visibleCases.length ? <CaseList cases={visibleCases} /> : <CasesEmptyState filtered={initialCases.length > 0} />}</motion.div>
  </div>;
}
