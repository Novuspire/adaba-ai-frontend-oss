"use client";

import {
  DotsThreeIcon,
  EyeIcon,
  FilePdfIcon,
  ImageIcon,
  LinkSimpleIcon,
  WaveformIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { EvidenceStep } from "@/components/survivor/report/evidence-step";
import { browserApiRequest } from "@/lib/api/browser";
import { evidenceWorkspaceSchema } from "@/features/case-review/schemas";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Evidence } from "@/features/evidence/types";

import {
  CaseEvidencePreviewDialog,
  type EvidencePreviewItem,
} from "@/components/survivor/cases/case-evidence-preview-dialog";
import type { EvidenceCategory, EvidenceItem } from "@/components/survivor/cases/mock-evidence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import type { Case } from "@/features/cases/types";

type EvidenceStatus = EvidencePreviewItem["status"];

const categories: { value: EvidenceCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "screenshots", label: "Screenshots" },
  { value: "documents", label: "Documents" },
  { value: "links", label: "Links" },
  { value: "audio", label: "Audio/Video" },
];



const categoryMeta = {
  screenshots: { label: "Screenshot", icon: ImageIcon, tone: "bg-brand-blue-surface text-brand-primary" },
  documents: { label: "Document", icon: FilePdfIcon, tone: "bg-emergency/10 text-emergency" },
  links: { label: "Link", icon: LinkSimpleIcon, tone: "bg-brand-blue-surface text-brand-interactive" },
  audio: { label: "Audio", icon: WaveformIcon, tone: "bg-brand-blue-surface text-brand-interactive" },
} as const;

const statusMeta: Record<EvidenceStatus, { label: string; className: string }> = {
  accepted: { label: "Accepted", className: "border-success/20 bg-success/10 text-status-accepted" },
  under_review: { label: "Under review", className: "border-brand-primary/15 bg-brand-blue-surface text-status-review" },
  needs_context: { label: "Needs context", className: "border-brand-gold-soft bg-brand-warm-surface text-status-context" },
};

export function CaseEvidenceTab({ report, itemsOverride, appearance = "survivor", onReview }: { report?: Case; itemsOverride?: EvidenceItem[]; appearance?: "survivor" | "lawyer"; onReview?: (item: EvidenceItem, status: EvidenceStatus, context: string) => Promise<void> }) {
  const [sort, setSort] = useState("newest");
  const [notice, setNotice] = useState("");
  const [reviewing, setReviewing] = useState<EvidenceItem | null>(null);
  const [requestText, setRequestText] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviews, setReviews] = useState<ReturnType<typeof evidenceWorkspaceSchema.parse> | null>(null);
  useEffect(() => {
    if (!report || report.status === "draft") return;
    const controller = new AbortController();
    void browserApiRequest(`/api/cases/${report.id}/evidence-workspace`, { signal: controller.signal }).then(value => setReviews(evidenceWorkspaceSchema.parse(value))).catch(() => { /* Saved evidence remains available if review metadata cannot refresh. */ });
    return () => controller.abort();
  }, [report]);
  async function review(item: EvidenceItem, status: EvidenceStatus, context = "") {
    if (!onReview || busy) return;
    setBusy(true); setNotice("");
    try { await onReview(item, status, context); setReviewing(null); setRequestText(""); setNotice(status === "needs_context" ? "Context request sent to the survivor." : "Evidence review saved."); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Review could not be saved."); }
    finally { setBusy(false); }
  }
  const [category, setCategory] = useState<EvidenceCategory>("all");
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [addedEvidence, setAddedEvidence] = useState<Evidence[]>([]);
  const [savedMessage, setSavedMessage] = useState("");
  const canAdd = report && !["closed", "court_ready"].includes(report.status);
  const records = report ? [...new Map([...addedEvidence, ...report.evidences].map(item => [item.id, item])).values()] : [];
  const baseItems: EvidenceItem[] = itemsOverride ?? (report ? records.map(item => ({
    id: item.id, name: item.media?.original_filename ?? item.link ?? "Evidence", category: item.variant === "image" ? "screenshots" : item.variant === "document" ? "documents" : item.variant === "link" ? "links" : "audio",
    added: new Date(item.date_added).toLocaleString("en-GB", { timeZone: "UTC" }).replace(", ", " · "), status: item.status,
    evidenceId: item.id, caseNumber: report.case_no, source: item.variant,
    live: { caseId: report.id, assetId: item.media?.id, mime: item.media?.mime_type, link: item.link, context: item.context },
  })) : []);
  const items = baseItems.map(item => {
    const saved = reviews?.items.find(value => value.id === item.id);
    return saved ? { ...item, status: saved.status, contextRequest: saved.context_request ? { message: saved.context_request.message, requestedBy: "Assigned lawyer", requestedOn: new Date(saved.context_request.at).toLocaleString("en-GB") } : undefined } : item;
  });
  const visibleEvidence = items.filter(item => category === "all" || item.category === category);
  if (appearance === "lawyer") visibleEvidence.sort((a,b) => (sort === "newest" ? -1 : 1) * ((a.live?.addedAt ?? "").localeCompare(b.live?.addedAt ?? "")));

  return (
    <>
      {report ? <div className="mb-5">
        {canAdd && !adding ? <Button type="button" onClick={() => { setSavedMessage(""); setAdding(true); }}>Add evidence</Button> : null}
        {!canAdd ? <p className="text-sm text-muted-foreground">Evidence uploads are unavailable while this case is {report.status === "closed" ? "closed" : "court ready"}. Contact your legal team if you need to add something.</p> : null}
        {savedMessage ? <p role="status" className="mt-3 text-sm text-success">{savedMessage}</p> : null}
        {adding && canAdd ? <EvidenceStep report={report} onCancel={() => setAdding(false)} onSaved={saved => {
          setAddedEvidence(current => [...current, ...saved]);
          setCategory("all"); setAdding(false); setSavedMessage("Your evidence has been saved to this report.");
        }} /> : null}
      </div> : null}
      <Card className="gap-0 py-0 shadow-none ring-border">
        <CardContent className="p-4 sm:p-6">
          {appearance === "lawyer" ? <h2 className="mb-4 font-heading text-xl font-bold">Evidence</h2> : null}
          <div className="flex flex-wrap items-center justify-between gap-3"><Tabs value={category} onValueChange={(value) => setCategory(value as EvidenceCategory)}>
            <TabsList variant="filters" className="max-w-full overflow-x-auto">
              {categories.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>{item.label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>{appearance === "lawyer" ? <label className="text-sm"><span className="sr-only">Sort evidence</span><select aria-label="Sort evidence" className="min-h-10 rounded-lg border border-border bg-card px-3 text-sm" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label> : null}</div>

          <div className="mt-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Evidence item</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleEvidence.map((item) => {
                  const categoryInfo = categoryMeta[item.category];
                  const statusInfo = statusMeta[item.status];
                  const Icon = categoryInfo.icon;
                  const [date, time] = item.added.split(" · ");

                  return (
                    <TableRow
                      key={item.id}
                      className={cn("cursor-pointer", item.status === "needs_context" && "bg-brand-blue-surface/60 outline outline-1 -outline-offset-1 outline-brand-primary/15")}
                      onClick={() => setSelectedEvidence(item)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className={cn("flex size-8 items-center justify-center rounded-md", categoryInfo.tone)}>
                            <Icon aria-hidden="true" className="size-5" />
                          </span>
                          <span className="max-w-52 truncate text-sm font-medium text-foreground">{item.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Icon aria-hidden="true" className={cn("size-4", categoryInfo.tone.split(" ").slice(1).join(" "))} />
                          {categoryInfo.label}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-col font-mono text-xs leading-5 text-muted-foreground">
                          <span>{date}</span>
                          <span>{time}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(statusInfo.className, appearance === "lawyer" && "rounded-full")}>{statusInfo.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="soft-outline"
                            size="icon-xs"
                            aria-label={`View ${item.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedEvidence(item);
                            }}
                          >
                            <EyeIcon aria-hidden="true" />
                          </Button>
                          <Popover><PopoverTrigger render={<Button
                            type="button"
                            variant="soft-outline"
                            size="icon-xs"
                            aria-label={`More actions for ${item.name}`}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <DotsThreeIcon aria-hidden="true" weight="bold" />
                          </Button>} /><PopoverContent align="end" className="w-56" onClick={event => event.stopPropagation()}>
                            <Button variant="ghost" className="justify-start" onClick={() => setSelectedEvidence(item)}>View evidence</Button>
                            <Button variant="ghost" className="justify-start" onClick={() => { void navigator.clipboard.writeText(item.evidenceId).then(() => setNotice("Evidence reference copied.")).catch(() => setNotice("Could not copy the reference.")); }}>Copy evidence reference</Button>
                            {onReview ? <><Button disabled={busy} variant="ghost" className="justify-start" onClick={() => void review(item, "accepted")}>Accept evidence</Button><Button disabled={busy} variant="ghost" className="justify-start" onClick={() => { setReviewing(item); setRequestText(""); }}>Request more context</Button><Button disabled={busy} variant="ghost" className="justify-start" onClick={() => void review(item, "under_review")}>Mark under review</Button></> : null}
                          </PopoverContent></Popover>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!visibleEvidence.length ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">{items.length ? "No evidence in this category." : "No evidence submitted."}</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {notice ? <p role="status" className="mt-3 text-sm">{notice}</p> : null}
      <Dialog open={Boolean(reviewing)} onOpenChange={open => { if (!open && !busy) setReviewing(null); }}><DialogContent><DialogHeader><DialogTitle>Request evidence context</DialogTitle><DialogDescription>{reviewing?.name}</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={event => { event.preventDefault(); if (reviewing && requestText.trim()) void review(reviewing,"needs_context",requestText); }}><label className="block space-y-2 text-sm">What needs clarification?<Textarea maxLength={3000} value={requestText} onChange={event => setRequestText(event.target.value)} required /></label><Button disabled={busy || !requestText.trim()} type="submit">{busy ? "Sending…" : "Send context request"}</Button></form></DialogContent></Dialog>
      <CaseEvidencePreviewDialog
        evidence={selectedEvidence}
        onOpenChange={(open) => {
          if (!open) setSelectedEvidence(null);
        }}
      />
    </>
  );
}
