"use client";

import Image from "next/image";
import { DownloadSimpleIcon, LockKeyIcon, UserCircleIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

import { CaseFilePreview } from "./case-file-preview";
import { downloadCaseFile } from "@/features/cases/files";
import { fetchCaseThread, sendCaseMessage } from "@/features/case-messaging/api";
import { safeWebUrl } from "@/features/cases/presentation";

export type EvidencePreviewItem = {
  live?: { addedAt?: string; reviewer?: boolean; caseId: string; assetId?: string; mime?: string; link?: string | null; context?: string | null };
  id: string;
  name: string;
  status: "accepted" | "under_review" | "needs_context";
  evidenceId: string;
  added: string;
  source: string;
  caseNumber: string;
  contextRequest?: {
    requestedBy: string;
    requestedOn: string;
    message: string;
  };
};

type CaseEvidencePreviewDialogProps = {
  evidence: EvidencePreviewItem | null;
  onOpenChange: (open: boolean) => void;
};

const statusMeta = {
  accepted: {
    label: "Accepted",
    className: "border-success/20 bg-success/10 text-status-accepted",
  },
  under_review: {
    label: "Under review",
    className: "border-brand-primary/15 bg-brand-blue-surface text-status-review",
  },
  needs_context: {
    label: "Needs context",
    className: "border-brand-gold-soft bg-brand-warm-surface text-status-context",
  },
} as const;

export function CaseEvidencePreviewDialog({ evidence, onOpenChange }: CaseEvidencePreviewDialogProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  if (!evidence) return null;
  const status = statusMeta[evidence.status];

  return (
    <Dialog open={Boolean(evidence)} onOpenChange={onOpenChange}>
      <DialogContent
        initialFocus={titleRef}
        showCloseButton={Boolean(evidence.live)}
        className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto p-4 sm:max-w-[560px] sm:p-5"
      >
        <DialogHeader className="min-w-0 pr-9">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <DialogTitle ref={titleRef} tabIndex={-1} className="min-w-0 wrap-anywhere font-semibold leading-snug focus:outline-none">
              {evidence.name}
            </DialogTitle>
            <Badge variant="outline" className={status.className}>{status.label}</Badge>
          </div>
          <DialogDescription className="sr-only">Review this evidence and its context.</DialogDescription>
        </DialogHeader>
        <CaseEvidencePreviewContent key={evidence.id} evidence={evidence} />
      </DialogContent>
    </Dialog>
  );
}

function CaseEvidencePreviewContent({ evidence }: { evidence: EvidencePreviewItem }) {
  const [context, setContext] = useState("");
  const [sendingContext, setSendingContext] = useState(false);
  const [contextError, setContextError] = useState("");
  const [contextRequestId] = useState(() => crypto.randomUUID());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [uploadedDate, uploadedTime] = evidence.added.split(" · ");
  const contextRequest = evidence.contextRequest;
  const live = evidence.live;
  const evidenceUrl = safeWebUrl(live?.link);

  async function downloadEvidence() {
    if (evidence.live) {
      if (!evidence.live.assetId) return;
      setDownloading(true); setDownloadError("");
      try { await downloadCaseFile(evidence.live.caseId, evidence.live.assetId, evidence.name, evidence.live.reviewer); }
      catch (failure) { setDownloadError(failure instanceof Error ? failure.message : "Download failed."); }
      finally { setDownloading(false); }
      return;
    }
    const link = document.createElement("a");
    link.href = "/community/landscape.svg";
    link.download = evidence.name;
    document.body.append(link);
    link.click();
    link.remove();
  }

  return (
    <>
        {live?.assetId ? (
          <div className="min-w-0 overflow-hidden rounded-lg bg-muted">
            <CaseFilePreview reviewer={live.reviewer} caseId={live.caseId} assetId={live.assetId} mime={live.mime ?? "application/octet-stream"} name={evidence.name} />
          </div>
        ) : !live ? (
          <div className="rounded-lg bg-muted p-3">
            <Image
              src="/community/landscape.svg"
              alt="Preview of the submitted Instagram profile screenshot"
              width={166}
              height={150}
              className="mx-auto h-auto max-w-full"
            />
          </div>
        ) : null}
        {evidenceUrl ? <a href={evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-primary underline">Open evidence link</a> : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs leading-4">
            <dt className="text-muted-foreground">Evidence ID</dt>
            <dd className="wrap-anywhere font-mono text-brand-primary">{evidence.evidenceId}</dd>
            <dt className="text-muted-foreground">Uploaded on</dt>
            <dd className="font-mono text-brand-primary">{uploadedDate} · {uploadedTime}</dd>
            <dt className="text-muted-foreground">Source</dt>
            <dd className="text-brand-primary">{evidence.source}</dd>
            <dt className="text-muted-foreground">Case</dt>
            <dd className="text-brand-primary">Case #{evidence.caseNumber}</dd>
          </dl>
          <Button type="button" variant="soft-outline" size="xs" className="ml-auto" onClick={() => void downloadEvidence()} disabled={downloading || Boolean(live && !live.assetId)}>
            <DownloadSimpleIcon data-icon="inline-start" aria-hidden="true" />
            Download
          </Button>
        </div>

        {downloadError ? <p role="alert" className="text-sm text-destructive">{downloadError}</p> : null}
        <Separator />

        <section aria-labelledby="evidence-context-heading">
          <h3 id="evidence-context-heading" className="font-heading text-sm font-semibold text-foreground">
            Context &amp; annotations
          </h3>

          {contextRequest ? (
            <Alert className="mt-3 border-brand-gold-soft bg-brand-warm-surface px-3 py-2.5 text-foreground">
              <UserCircleIcon aria-hidden="true" className="text-brand-gold-ink" />
              <AlertTitle className="text-xs text-brand-primary">
                {contextRequest.requestedBy}
                <span className="mx-2 text-muted-foreground">·</span>
                <span className="font-mono text-muted-foreground">{contextRequest.requestedOn}</span>
              </AlertTitle>
              <AlertDescription className="mt-0.5 text-xs leading-4 text-foreground">
                {contextRequest.message}
              </AlertDescription>
            </Alert>
          ) : (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">No additional context has been requested for this evidence.</p>
          )}

          {evidence.live ? <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{evidence.live.context || "No context was supplied."}</p> : null}
          {(!evidence.live || (contextRequest && !evidence.live.reviewer)) ? <form
            className="mt-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!context.trim() || sendingContext) return;
              if (!evidence.live) { setIsSubmitted(true); return; }
              setSendingContext(true); setContextError("");
              try {
                const thread = await fetchCaseThread(evidence.live.caseId);
                await sendCaseMessage(evidence.live.caseId, { content: `Evidence clarification reply\nEvidence: ${evidence.name}\n\n${context.trim()}`, request_id: contextRequestId, assignment_token: thread.assignment_token });
                setIsSubmitted(true); setContext("");
              } catch (error) { setContextError(error instanceof Error ? error.message : "Context could not be sent."); }
              finally { setSendingContext(false); }
            }}
          >
            <div className="relative">
              <Textarea
                value={context}
                onChange={(event) => {
                  setContext(event.target.value.slice(0, 1000));
                  setIsSubmitted(false);
                }}
                maxLength={1000}
                placeholder="Add context for your legal team…"
                aria-label="Additional context for legal team"
                className="min-h-20 resize-none pr-16 pb-7 text-xs leading-5"
              />
              <span className="pointer-events-none absolute right-3 bottom-2 font-mono text-[10px] text-muted-foreground">
                {context.length}/1,000
              </span>
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p aria-live="polite" className="text-xs text-muted-foreground">
                {contextError || (isSubmitted ? evidence.live ? "Context sent to your assigned lawyer." : "Context submitted in this preview." : null)}
              </p>
              <Button type="submit" size="xs" disabled={!context.trim() || sendingContext || isSubmitted}>
                Submit context
              </Button>
            </div>
          </form> : null}

          <p className="mt-3 flex items-center gap-1.5 text-[11px] leading-4 text-muted-foreground">
            <LockKeyIcon aria-hidden="true" />
            Only you and your assigned legal team can view this context.
          </p>
        </section>
    </>
  );
}
