"use client";

import type { ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type CaseDetailTab = "overview" | "messages" | "testimony" | "timeline" | "evidence" | "documents";

const tabs: { value: CaseDetailTab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "messages", label: "Messages" },
  { value: "testimony", label: "My Testimony" },
  { value: "timeline", label: "Timeline" },
  { value: "evidence", label: "Evidence" },
  { value: "documents", label: "Documents" },
];

export function CaseDetailTabs({ value, onValueChange, messageCount }: { messageCount?: ReactNode; value: CaseDetailTab; onValueChange: (value: CaseDetailTab) => void }) {
  return <Tabs value={value} onValueChange={(nextValue) => onValueChange(nextValue as CaseDetailTab)} className="mt-6 max-w-full overflow-x-auto"><TabsList aria-label="Case sections">{tabs.map((tab) => <TabsTrigger key={tab.value} value={tab.value}>{tab.label}{tab.value === "messages" ? messageCount : null}</TabsTrigger>)}</TabsList></Tabs>;
}
