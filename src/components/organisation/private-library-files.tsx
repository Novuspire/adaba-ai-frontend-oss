"use client";

import { useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { ChevronDown, FileText, RefreshCw } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";
import { privateLibraryFilesKey, referenceDetailsSchema, type ReferenceDetails } from "@/features/library/schema";
import { PrivateLibraryFileDetails, privateFilesPath } from "./private-library-file-details";

const filesPage = z.object({
  documents: z.array(z.object({
    document_id: z.string(),
    name: z.string(),
    size_bytes: z.number().int().nonnegative(),
    display_title: z.string().nullish(),
    use_for_triage: z.boolean().nullish(),
    source_details: referenceDetailsSchema.nullish(),
    jurisdiction_override: z.string().nullish(),
  })),
  next_cursor: z.string().nullable(),
});

const formatNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const generatedName = /^([a-f0-9]{32})\.(pdf|txt|md)$/i;
const fileTypes: Record<string, string> = { pdf: "PDF", txt: "text file", md: "Markdown file" };

function fileSize(bytes: number) {
  if (bytes >= 1_000_000) return `${formatNumber.format(bytes / 1_000_000)} MB`;
  if (bytes >= 1_000) return `${formatNumber.format(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

export function PrivateLibraryFiles({
  defaultJurisdiction, uploadBusy, onUploadWithDetails,
}: {
  defaultJurisdiction: string;
  uploadBusy: boolean;
  onUploadWithDetails: (title: string | null | undefined, details: ReferenceDetails | null | undefined) => void;
}) {
  const client = useQueryClient();
  const refreshButton = useRef<HTMLButtonElement>(null);
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [removalError, setRemovalError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batch, setBatch] = useState<string[] | null>(null);
  const [removedCount, setRemovedCount] = useState(0);
  const removing = useRef(false);
  const [busy, setBusy] = useState(false);
  const files = useInfiniteQuery({
    queryKey: privateLibraryFilesKey,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams();
      if (pageParam) params.set("cursor", pageParam);
      const data = await browserApiRequest<unknown>(
        `${privateFilesPath}${params.size ? `?${params}` : ""}`,
        { signal },
      );
      return filesPage.parse(data);
    },
    getNextPageParam: (lastPage, _pages, _pageParam, cursors) =>
      lastPage.next_cursor && !cursors.includes(lastPage.next_cursor) ? lastPage.next_cursor : undefined,
    retry: false,
  });
  const documents = [...new Map(files.data?.pages.flatMap(page =>
    page.documents.map(document => [document.document_id, document] as const),
  )).values()];
  const selectedIds = documents.filter(document => selected.has(document.document_id)).map(document => document.document_id);
  const selectedAll = documents.length > 0 && selectedIds.length === documents.length;
  const error = files.error instanceof ApiError
    ? files.error.message
    : "Could not load the private library files. Try again.";

  function removeFromList(ids: Set<string>) {
    setSelected(current => new Set([...current].filter(id => !ids.has(id))));
    client.setQueryData<InfiniteData<z.infer<typeof filesPage>>>(privateLibraryFilesKey, current => current && ({
      ...current,
      pages: current.pages.map(page => ({
        ...page,
        documents: page.documents.filter(entry => !ids.has(entry.document_id)),
      })),
    }));
  }

  async function removeSelected(ids: string[]) {
    if (removing.current) return;
    removing.current = true;
    setBusy(true);
    setRemovedCount(0);
    const removed = new Set<string>();
    try {
      await client.cancelQueries({ queryKey: privateLibraryFilesKey });
      for (const documentId of ids) {
        try {
          await browserApiRequest(`${privateFilesPath}?${new URLSearchParams({ document_id: documentId })}`, {
            method: "DELETE",
          });
          removed.add(documentId);
          setRemovedCount(removed.size);
        } catch (cause) {
          if (cause instanceof ApiError && [401, 403, 429].includes(cause.status)) break;
        }
      }
      const refreshed = await files.refetch();
      const pages = refreshed.isSuccess ? refreshed.data?.pages : undefined;
      if (pages?.length && !pages.at(-1)?.next_cursor) {
        const listed = new Set(pages.flatMap(page => page.documents.map(document => document.document_id)));
        for (const id of ids) {
          if (!listed.has(id)) removed.add(id);
        }
      }
      removeFromList(removed);
      if (removed.size === ids.length) {
        setNotice(`${removed.size} ${removed.size === 1 ? "file" : "files"} removed. Search updates when the library syncs.`);
      } else {
        setRemovalError(`Confirmed ${removed.size} of ${ids.length} removals. Refresh files before retrying.`);
      }
    } finally {
      removing.current = false;
      setBusy(false);
      setBatch(null);
    }
  }

  return (
    <section aria-label="Private library files" className="space-y-3" aria-busy={files.isFetching}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-organisation-muted">
          {files.isPending ? "Loading files…" : documents.length
            ? `${documents.length} ${documents.length === 1 ? "file" : "files"}${files.hasNextPage ? " shown" : ""}`
            : files.data ? "There are no files in the private library yet." : ""}
        </p>
        <Button ref={refreshButton} type="button" variant="outline" size="sm" disabled={busy || files.isFetching} onClick={() => void files.refetch()}>
          <RefreshCw aria-hidden="true" /> Refresh files
        </Button>
      </div>
      {files.isError ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {removalError ? <p role="alert" className="text-sm text-destructive">{removalError}</p> : null}
      {notice ? <p role="status" className="text-sm text-organisation-muted">{notice}</p> : null}
      {documents.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-organisation-line bg-organisation-surface">
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-organisation-line px-4 py-2 sm:px-5">
            <label className="flex min-h-9 items-center gap-3 text-sm font-medium text-organisation-ink">
              <input type="checkbox" className="size-4 accent-brand-primary" checked={selectedAll} disabled={busy}
                ref={input => { if (input) input.indeterminate = !selectedAll && selectedIds.length > 0; }}
                onChange={event => setSelected(event.target.checked ? new Set(documents.map(document => document.document_id)) : new Set())} />
              {files.hasNextPage ? "Select all shown" : "Select all files"}
            </label>
            {selectedIds.length ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm tabular-nums text-organisation-muted">{selectedIds.length} selected</span>
                <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={() => {
                  setRemovalError("");
                  setNotice("");
                  setOpenFile(null);
                  setBatch(selectedIds);
                }}>Remove selected files</Button>
              </div>
            ) : null}
          </div>
          <ul aria-label="Uploaded files" className="divide-y divide-organisation-line">
          {documents.map(document => {
            const generated = generatedName.exec(document.name);
            const title = document.display_title || (generated
              ? `Untitled ${fileTypes[generated[2].toLowerCase()]}`
              : document.name);
            const expanded = openFile === document.document_id;
            const reference = generated?.[1].slice(0, 8).toUpperCase();
            return (
              <li key={document.document_id}>
                <div className="flex items-start">
                  <label className="flex h-12 shrink-0 cursor-pointer items-center px-4 sm:ps-5">
                    <input type="checkbox" className="size-4 accent-brand-primary" disabled={busy}
                      checked={selected.has(document.document_id)}
                      aria-label={`Select ${title}${reference ? ` (file ref. ${reference})` : ""}`}
                      onChange={event => {
                        const checked = event.target.checked;
                        setSelected(current => {
                          const next = new Set(current);
                          if (checked) next.add(document.document_id);
                          else next.delete(document.document_id);
                          return next;
                        });
                      }} />
                  </label>
                <button type="button" aria-expanded={expanded}
                  disabled={busy}
                  className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-start gap-3 px-2 py-3 pe-4 text-left hover:bg-brand-blue-surface/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:pe-5"
                  onClick={() => { setNotice(""); setOpenFile(expanded ? null : document.document_id); }}>
                  <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-primary" />
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className="block font-medium text-organisation-ink">{title}</span>
                    {reference ? (
                      <span className="mt-1 block text-xs text-organisation-muted" title={document.name}>
                        File ref. {reference}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-sm text-organisation-muted tabular-nums">{fileSize(document.size_bytes)}</span>
                  <ChevronDown aria-hidden="true" className={`mt-0.5 size-4 shrink-0 text-brand-primary ${expanded ? "rotate-180" : ""}`} />
                </button>
                </div>
                {expanded ? <PrivateLibraryFileDetails
                  id={document.document_id}
                  title={document.display_title}
                  useForTriage={document.use_for_triage}
                  sourceDetails={document.source_details}
                  jurisdictionOverride={document.jurisdiction_override}
                  defaultJurisdiction={defaultJurisdiction}
                  uploadBusy={uploadBusy}
                  onUploadWithDetails={() => onUploadWithDetails(document.display_title, document.source_details)}
                  onSaved={async () => { await files.refetch(); }}
                  onRemoved={() => {
                    setOpenFile(null);
                    setNotice("File removed. Search updates when the library syncs.");
                    refreshButton.current?.focus();
                    removeFromList(new Set([document.document_id]));
                    void client.invalidateQueries({ queryKey: privateLibraryFilesKey });
                  }}
                /> : null}
              </li>
            );
          })}
          </ul>
        </div>
      ) : null}
      {files.hasNextPage ? (
        <Button type="button" variant="outline" disabled={busy || files.isFetching} onClick={() => void files.fetchNextPage()}>
          {files.isFetchingNextPage ? "Loading more…" : "Load more files"}
        </Button>
      ) : null}
      <Dialog open={batch !== null} onOpenChange={open => { if (!open && !busy) setBatch(null); }}>
        {batch ? (
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Remove {batch.length} {batch.length === 1 ? "file" : "files"}?</DialogTitle>
              <DialogDescription>
                These files will be permanently deleted from the private knowledge base. Search results update after the library syncs.
              </DialogDescription>
            </DialogHeader>
            {busy ? <p role="status" className="text-sm text-organisation-muted">{removedCount} of {batch.length} files removed.</p> : null}
            <DialogFooter>
              <Button variant="soft-outline" disabled={busy} onClick={() => setBatch(null)}>Cancel</Button>
              <Button variant="destructive" loading={busy} loadingText="Removing files…" onClick={() => void removeSelected(batch)}>
                Remove {batch.length === 1 ? "file" : "files"} from library
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </section>
  );
}
