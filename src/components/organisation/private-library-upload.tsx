"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";

import { LIBRARY_MAX_FILE, LIBRARY_UPLOAD_PATH, stageLibraryDocument, type LibraryUploadJob } from "@/lib/ai/library-upload";
import { emptyReferenceDetails, referenceDetailsSchema, privateLibraryFilesKey, type ReferenceDetails } from "@/features/library/schema";
import { ReferenceDetailsFields } from "@/components/library/reference-details-fields";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LibraryJurisdictionDefault, librarySettingsPath, type LibrarySettings } from "./library-jurisdiction-default";
import { PrivateLibraryFiles } from "./private-library-files";

type UploadItem = { id: string; file?: File; filename: string; details?: ReferenceDetails; status: "selected" | "uploading" | "checking" | LibraryUploadJob["status"]; progress?: number; message?: string; receiptId?: string };
const labels = { selected: "Selected", awaiting_upload: "Upload not finished", checking: "Checking…", queued: "Queued for indexing", processing: "Sending to library…", uploading: "Uploading…", accepted: "Accepted for indexing", failed: "Not uploaded", unconfirmed: "Check library" };
const MAX_FILES = 50;

export function PrivateLibraryUpload() {
  const client = useQueryClient();
  const { data: preferences, isPending: loadingPreferences, isError: preferencesError } = useQuery({
    queryKey: [librarySettingsPath],
    queryFn: ({ signal }) => browserApiRequest<LibrarySettings>(librarySettingsPath, { signal }),
    retry: false,
  });
  const defaultJurisdiction = preferences?.default_jurisdiction ?? "";
  const uploadDetails = useRef<HTMLDetailsElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [copyDetails, setCopyDetails] = useState<ReferenceDetails | null>(null);
  const [batch, setBatch] = useState(emptyReferenceDetails());
  const [items, setItems] = useState<UploadItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const running = useRef(false);
  useEffect(() => () => {
    const pending = controller.current;
    controller.current = null;
    pending?.abort();
  }, []);

  function update(id: string, changes: Partial<UploadItem>) {
    setItems(current => current.map(item => item.id === id ? { ...item, ...changes } : item));
  }

  // Durable backend status survives navigation and refresh. Local file bytes never enter app storage.
  useEffect(() => {
    const current = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const jobs = await browserApiRequest<LibraryUploadJob[]>(LIBRARY_UPLOAD_PATH, { signal: current.signal });
        if (current.signal.aborted) return;
        setHistoryError("");
        setItems(existing => {
          const merged = existing.map(item => {
            const job = jobs.find(job => job.id === item.id);
            return job && !["selected", "uploading"].includes(item.status) ? { ...item, ...job } : item;
          });
          return [...merged, ...jobs.filter(job => !existing.some(item => item.id === job.id))];
        });
      } catch (cause) {
        if (!current.signal.aborted) setHistoryError(cause instanceof ApiError ? cause.message : "Upload statuses are temporarily unavailable.");
      }
      if (!current.signal.aborted) timer = setTimeout(refresh, document.hidden ? 30000 : 5000);
    }
    void refresh();
    return () => { current.abort(); clearTimeout(timer); };
  }, []);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current) return;
    const queued = items.filter(item => item.status === "selected" && item.file);
    if (!queued.length) return;
    if (queued.some(item => !referenceDetailsSchema.safeParse(item.details).success)) { setError("Add details for each selected document before uploading."); return; }
    running.current = true;
    setBusy(true);
    setError("");
    const current = new AbortController();
    controller.current = current;
    try {
      for (const item of queued) {
        update(item.id, { status: "uploading", progress: 0, message: undefined });
        try {
          const job = await stageLibraryDocument(item.id, item.file!, current.signal,
            progress => update(item.id, { progress }), referenceDetailsSchema.parse(item.details));
          if (current.signal.aborted) return;
          update(item.id, { ...job, file: undefined });
        } catch (cause) {
          if (current.signal.aborted) return;
          // Completion can arrive even if its HTTP response is lost. Check durable status;
          // never repeat a provider ingestion after an ambiguous result.
          update(item.id, { status: "checking", message: "Checking upload status…" });
          try {
            const job = await browserApiRequest<LibraryUploadJob>(`${LIBRARY_UPLOAD_PATH}/${item.id}`, { signal: current.signal });
            if (job.status === "awaiting_upload") {
              const completed = await browserApiRequest<LibraryUploadJob>(`${LIBRARY_UPLOAD_PATH}/${item.id}/complete`, { method: "POST", signal: current.signal });
              update(item.id, { ...completed, file: undefined });
            } else update(item.id, { ...job, file: undefined });
          } catch (recovery) {
            const rejected = recovery instanceof ApiError && [404, 409, 410, 422].includes(recovery.status);
            update(item.id, { status: rejected ? "failed" : "unconfirmed", message: rejected
              ? "The upload was not completed. Select the document again to retry."
              : "Confirmation is pending. Check this upload before trying again." });
          }
          if (!(cause instanceof ApiError) || [401, 403, 429].includes(cause.status) || cause.status >= 500) {
            setError("Upload paused. Remaining documents are still selected.");
            break;
          }
        }
      }
    } finally {
      if (controller.current === current) {
        controller.current = null;
        running.current = false;
        setBusy(false);
        void client.invalidateQueries({ queryKey: privateLibraryFilesKey });
      }
    }
  }

  const queuedCount = items.filter(item => item.status === "selected").length;
  const uploadedCount = items.filter(item => item.status === "accepted").length;
  return <section aria-labelledby="private-documents-title" className="space-y-4">
    <div>
      <h2 id="private-documents-title" className="dashboard-type-section-title font-heading font-bold text-organisation-ink">Private legal library</h2>
    </div>
    <LibraryJurisdictionDefault value={defaultJurisdiction} loading={loadingPreferences}
      onSaved={settings => client.setQueryData([librarySettingsPath], settings)} />
    {preferencesError ? <p role="status" className="text-sm text-organisation-muted">Could not load the default jurisdiction.</p> : null}
    <details ref={uploadDetails} className="group rounded-xl border border-organisation-line bg-organisation-surface">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-blue-surface/50 focus-visible:outline-2 focus-visible:outline-ring sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2"><Upload aria-hidden="true" className="size-4" /> Add documents</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <form onSubmit={upload} className="space-y-3 border-t border-organisation-line p-4 sm:p-5">
      {copyDetails ? <div className="flex flex-wrap items-center gap-2 text-sm">
        <p>Choose the file from your device to upload a copy with source details.</p>
        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setCopyDetails(null)}>Cancel copy</Button>
      </div> : null}
      <label htmlFor="private-library-file" className="block text-sm font-medium">{copyDetails ? "Choose file" : "Choose files"}</label>
      <input ref={fileInput} id="private-library-file" type="file" multiple={!copyDetails} accept=".txt,.md,.pdf" disabled={busy || loadingPreferences}
        onChange={(event) => {
          const selected = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (selected.length > MAX_FILES) { setError(`Choose up to ${MAX_FILES} documents at a time.`); return; }
          setError("");
          const additions = selected.map(file => {
            const valid = file.size > 0 && file.size <= LIBRARY_MAX_FILE && file.name.length <= 150 && !/[\x00-\x1f\x7f/\\]/.test(file.name) && /\.(txt|md|pdf)$/i.test(file.name);
            const initial = copyDetails ?? batch;
            const details = {
              ...initial,
              jurisdiction: initial.jurisdiction || defaultJurisdiction,
              source_title: (copyDetails?.source_title || file.name.replace(/\.[^.]+$/, "")).slice(0, 200),
            };
            return { id: crypto.randomUUID(), file, filename: file.name, details, status: valid ? "selected" : "failed", message: valid ? undefined : "Choose a TXT, Markdown or PDF file up to 50 MB." } satisfies UploadItem;
          });
          setItems(current => [...current, ...additions.filter(addition => !current.some(item => item.file?.name === addition.file?.name && item.file?.size === addition.file?.size && item.file?.lastModified === addition.file?.lastModified))]);
          if (additions.some(item => item.status === "selected")) setCopyDetails(null);
        }}
        className="block w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-2" />
      <p className="text-xs leading-5 text-muted-foreground">Up to 50 documents at a time · TXT, Markdown or PDF · 50 MB each</p>
      {queuedCount > 1 ? <details className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold text-brand-primary">Set shared details for this batch</summary><div className="mt-4 space-y-4"><ReferenceDetailsFields value={batch} onChange={setBatch} disabled={busy} batch /><Button type="button" variant="outline" disabled={busy} onClick={() => setItems(current => current.map(item => item.status === "selected" ? { ...item, details: { ...batch, jurisdiction: item.details?.jurisdiction ?? defaultJurisdiction, source_title: item.details?.source_title || item.filename } } : item))}>Apply to selected documents</Button></div></details> : null}
      {items.filter(item => item.status === "selected" && item.details).map(item => <details key={item.id} open={queuedCount === 1} className="rounded-lg border p-4"><summary className="cursor-pointer break-words text-sm font-medium">{item.filename} · {referenceDetailsSchema.safeParse(item.details).success ? "Details ready" : "Add document details"}</summary><div className="mt-4"><ReferenceDetailsFields value={item.details!} onChange={details => update(item.id, { details })} disabled={busy} /></div></details>)}
      <Button type="submit" disabled={busy || !queuedCount}><Upload aria-hidden="true" />{busy ? "Uploading documents…" : queuedCount ? `Upload ${queuedCount} ${queuedCount === 1 ? "document" : "documents"}` : "Upload documents"}</Button>
      </form>
    </details>
    {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
    {historyError ? <p role="status" className="text-sm text-organisation-muted">{historyError}</p> : null}
    {items.length ? <>
      <p role="status" className="mt-4 text-sm text-muted-foreground">{uploadedCount} of {items.length} accepted for indexing{busy ? " · Please keep this page open." : ""}</p>
      <ul aria-label="Document uploads" className="mt-2 max-h-80 space-y-2 overflow-y-auto">
        {items.map(item => <li key={item.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 flex-1 basis-40 break-words text-sm font-medium">{item.filename}</p>
            <span className={`shrink-0 text-xs ${item.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>{item.status === "uploading" ? `Uploading ${item.progress ?? 0}%` : labels[item.status]}</span>
            {item.status === "selected" || (item.status === "failed" && item.file) ? <Button type="button" size="icon" variant="ghost" disabled={busy} aria-label={`Remove ${item.filename}`} onClick={() => setItems(current => current.filter(entry => entry.id !== item.id))}><X aria-hidden="true" /></Button> : null}
          </div>
          {item.status === "awaiting_upload" ? <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={async () => {
            try {
              const job = await browserApiRequest<LibraryUploadJob>(`${LIBRARY_UPLOAD_PATH}/${item.id}/complete`, { method: "POST" });
              update(item.id, job);
            } catch (cause) { update(item.id, { message: cause instanceof Error ? cause.message : "Select the document again to finish uploading." }); }
          }}>Check upload</Button> : null}
          {item.message ? <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.message}</p> : null}
          {item.status === "uploading" ? <progress aria-label={`Uploading ${item.filename}`} value={item.progress ?? 0} max={100} className="mt-2 h-1.5 w-full accent-primary" /> : null}
          {item.receiptId ? <details className="mt-1 text-xs text-muted-foreground"><summary className="cursor-pointer">Upload reference</summary><p className="mt-1 break-all">{item.receiptId}</p></details> : null}
        </li>)}
      </ul>
      {uploadedCount ? <p className="mt-2 text-xs text-muted-foreground">Indexing may take a few minutes.</p> : null}
    </> : null}
    <PrivateLibraryFiles defaultJurisdiction={defaultJurisdiction} uploadBusy={busy || loadingPreferences} onUploadWithDetails={(title, details) => {
      setCopyDetails({ ...(details ?? emptyReferenceDetails()), source_title: title ?? details?.source_title ?? "" });
      if (uploadDetails.current) uploadDetails.current.open = true;
      fileInput.current?.focus();
    }} />
  </section>;
}
