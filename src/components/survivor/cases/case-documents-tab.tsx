"use client";

import { DownloadSimpleIcon, EyeIcon, FilePdfIcon, FileTextIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { Case } from "@/features/cases/types";
import { downloadCaseFile } from "@/features/cases/files";
import { CaseFilePreview } from "./case-file-preview";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type DocumentStatus = "available" | "filed" | "received" | "superseded";

type CaseDocument = {
  assetId?: string;
  mime?: string;
  id: string;
  name: string;
  type: string;
  sharedOn: string;
  status: DocumentStatus;
};

const statusMeta: Record<DocumentStatus, { label: string; className: string }> = {
  available: { label: "Available", className: "border-brand-primary/15 bg-brand-blue-surface text-brand-primary" },
  filed: { label: "Filed", className: "border-success/20 bg-success/10 text-status-accepted" },
  received: { label: "Received", className: "border-success/25 bg-success/15 text-success" },
  superseded: { label: "Superseded", className: "border-border bg-muted text-muted-foreground" },
};

export function CaseDocumentsTab({ caseNumber, report }: { caseNumber: string; report: Case }) {
  const documents: CaseDocument[] = report.documents.map(item => ({ id: item.id,
    name: item.title ?? item.media?.original_filename ?? "Case document", type: item.type.split("_").map(word => word[0].toUpperCase()+word.slice(1)).join(" "),
    sharedOn: new Date(item.date_added).toLocaleDateString("en-GB"), status: item.status, assetId: item.media?.id, mime: item.media?.mime_type }));
  const [selectedId, setSelectedId] = useState(documents[0]?.id);
  const selectedDocument = documents.find(item => item.id === selectedId) ?? documents[0];
  const setSelectedDocument = (item: CaseDocument) => setSelectedId(item.id);
  const [preview, setPreview] = useState(false), [error, setError] = useState(""), [downloading, setDownloading] = useState(false);

  async function downloadDocument(documentId = selectedDocument?.id) {
    if (report) {
      const target = documents.find(item => item.id === documentId) ?? selectedDocument;
      if (!target?.assetId) { setError("No downloadable file has been shared for this document."); return; }
      setError(""); setDownloading(true);
      try { await downloadCaseFile(report.id, target.assetId, target.name); }
      catch (failure) { setError(failure instanceof Error ? failure.message : "Download failed."); }
      finally { setDownloading(false); }
      return;
    }
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.95fr)_minmax(290px,0.88fr)] xl:gap-5">
      <Card className="gap-0 py-0 shadow-none ring-border">
        <CardContent className="p-4 sm:p-5">
          <header className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-lg bg-brand-blue-surface text-brand-primary ring-1 ring-brand-primary/10">
              <FileTextIcon aria-hidden="true" className="size-7" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">Case Documents</h2>
              <p className="text-sm text-muted-foreground">Formal documents shared with you for this case.</p>
            </div>
          </header>

          <Separator className="my-5" />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Shared</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => {
                const status = statusMeta[document.status];
                const isSelected = selectedDocument?.id === document.id;

                return (
                  <TableRow
                    key={document.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedDocument(document)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <FilePdfIcon aria-hidden="true" className="size-5 text-emergency" weight="fill" />
                        <span className="max-w-48 truncate text-sm font-medium text-foreground">{document.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{document.type}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{document.sharedOn}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={status.className}>{status.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="soft-outline"
                          size="icon-xs"
                          aria-label={`View ${document.name}`}
                          disabled={Boolean(report && !document.assetId)}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedDocument(document); setPreview(true);
                          }}
                        >
                          <EyeIcon aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="soft-outline"
                          size="icon-xs"
                          aria-label={`Download ${document.name}`}
                          disabled={downloading || Boolean(report && !document.assetId)}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedDocument(document);
                            void downloadDocument(document.id);
                          }}
                        >
                          <DownloadSimpleIcon aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!documents.length ? <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No documents have been shared with you yet.</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedDocument ? <Card className="gap-0 py-0 shadow-none ring-border">
        <CardContent className="p-4 sm:p-5">
          <header className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-lg bg-brand-blue-surface text-brand-primary ring-1 ring-brand-primary/10">
              <FileTextIcon aria-hidden="true" className="size-7" />
            </span>
            <h2 className="font-heading text-lg font-bold text-foreground">Document details</h2>
          </header>

          <div className="mt-6 grid grid-cols-[88px_minmax(0,1fr)] items-start gap-4">
            <div className="flex aspect-[0.78] items-center justify-center rounded-md border border-border bg-card p-2 shadow-sm">
              <div className="flex h-full w-full flex-col items-center justify-center rounded-sm bg-muted/50 text-emergency">
                {selectedDocument.mime === "application/pdf" || selectedDocument.name.toLowerCase().endsWith(".pdf") ? <FilePdfIcon aria-hidden="true" className="size-8" weight="fill" /> : <FileTextIcon aria-hidden="true" className="size-8" weight="fill" />}
                <span className="mt-2 font-heading text-xs font-bold tracking-wide text-muted-foreground">{selectedDocument.mime === "application/pdf" || selectedDocument.name.toLowerCase().endsWith(".pdf") ? "PDF" : selectedDocument.name.split(".").at(-1)?.toUpperCase() ?? "FILE"}</span>
              </div>
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-xl font-bold text-foreground">{selectedDocument.name}</h3>
              <dl className="mt-3 grid gap-y-3 text-sm">
                <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-3">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="text-muted-foreground">{selectedDocument.type}</dd>
                </div>
                <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-3">
                  <dt className="text-muted-foreground">Shared on</dt>
                  <dd className="text-muted-foreground">{selectedDocument.sharedOn}</dd>
                </div>
                <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-3">
                  <dt className="text-muted-foreground">Case ID</dt>
                  <dd className="font-mono text-muted-foreground">#{caseNumber}</dd>
                </div>
              </dl>
            </div>
          </div>

          <Separator className="my-6" />

          <div className="flex flex-col gap-3 sm:flex-row xl:flex-col 2xl:flex-row">
            <Button type="button" className="flex-1" onClick={() => setPreview(true)} disabled={Boolean(report && !selectedDocument.assetId)}>
              <EyeIcon data-icon="inline-start" aria-hidden="true" />
              View document
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => void downloadDocument()} disabled={downloading || Boolean(report && !selectedDocument.assetId)}>
              <DownloadSimpleIcon data-icon="inline-start" aria-hidden="true" />
              Download
            </Button>
          </div>
        </CardContent>
      </Card> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {report && selectedDocument ? <Dialog open={preview} onOpenChange={setPreview}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{selectedDocument.name}</DialogTitle><DialogDescription>Document shared with case #{caseNumber}.</DialogDescription></DialogHeader>{selectedDocument.assetId ? <CaseFilePreview key={selectedDocument.id} caseId={report.id} assetId={selectedDocument.assetId} name={selectedDocument.name} mime={selectedDocument.mime ?? "application/octet-stream"} /> : <p>No file has been shared.</p>}</DialogContent></Dialog> : null}
    </div>
  );
}
