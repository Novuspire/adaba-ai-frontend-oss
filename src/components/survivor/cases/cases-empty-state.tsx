import Link from "next/link";
import { FolderOpenIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export function CasesEmptyState({ filtered = false }: { filtered?: boolean }) {
  return <Empty className="min-h-[340px] border border-border bg-card"><EmptyHeader><EmptyMedia variant="icon"><FolderOpenIcon aria-hidden="true" /></EmptyMedia><EmptyTitle>{filtered ? "No matching cases" : "Your cases will appear here"}</EmptyTitle><EmptyDescription>{filtered ? "Try a different status or case ID." : "When you’re ready, begin a report and we’ll guide you through each step."}</EmptyDescription></EmptyHeader>{!filtered ? <EmptyContent><Button render={<Link href="/survivor/reports/new" />} nativeButton={false}><PlusIcon data-icon="inline-start" aria-hidden="true" />Start a new case</Button></EmptyContent> : null}</Empty>;
}
