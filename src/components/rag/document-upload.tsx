"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";

type Sync = { status: string; jobId?: string; filename?: string; failed?: number };
const active = new Set(["STARTING", "IN_PROGRESS"]);
export function DocumentUpload({ disabled }: { disabled: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [sync, setSync] = useState<Sync | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const indexing = !!sync && active.has(sync.status);
  useEffect(() => {
    if (!indexing || !sync?.jobId) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const next = await browserApiRequest<Sync>("/api/rag/demo", { method: "POST", body: JSON.stringify({ action: "status", jobId: sync.jobId }), signal: controller.signal });
        setSync({ ...next, jobId: sync.jobId, filename: sync.filename });
        setError("");
      } catch (err) {
        if (!controller.signal.aborted) { setError(err instanceof Error ? err.message : "Could not check indexing."); setSync({ ...sync, status: "CHECK_REQUIRED" }); }
      }
    }, 5000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [indexing, sync]);
  async function upload() {
    if (!file) return;
    setError("");
    if (!/\.(txt|md|pdf)$/i.test(file.name) || file.size > 5 * 1024 * 1024 || file.size === 0) {
      setError("Choose a non-empty TXT, Markdown or PDF file up to 5 MB."); return;
    }
    setBusy(true);
    try {
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",", 2)[1]);
        reader.onerror = () => reject(new Error("The file could not be read."));
        reader.readAsDataURL(file);
      });
      setSync(await browserApiRequest<Sync>("/api/rag/demo", { method: "POST", body: JSON.stringify({ action: "upload", filename: file.name, content }), signal: AbortSignal.timeout(95_000) }));
    } catch (err) { setError(err instanceof Error ? err.message : "Upload failed. Please try again."); }
    finally { setBusy(false); }
  }
  async function retrySync() {
    setBusy(true); setError("");
    try {
      const payload = sync?.status === "CHECK_REQUIRED" && sync.jobId ? { action: "status", jobId: sync.jobId } : { action: "sync" };
      const result = await browserApiRequest<Sync>("/api/rag/demo", { method: "POST", body: JSON.stringify(payload), signal: AbortSignal.timeout(95_000) });
      setSync({ ...result, jobId: result.jobId ?? sync?.jobId, filename: sync?.filename });
    } catch (err) { setError(err instanceof Error ? err.message : "Could not start indexing."); }
    finally { setBusy(false); }
  }
  return <details className="mt-8 border-t border-border pt-5">
    <summary className="cursor-pointer font-heading text-sm font-semibold text-brand-primary">Add a document</summary>
    <label htmlFor="reference-document" className="sr-only">Choose a document</label>
    <input id="reference-document" type="file" accept=".txt,.md,.pdf" disabled={disabled || busy || indexing} onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(""); }} className="mt-2 w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-2 file:text-brand-primary" />
    <Button onClick={upload} className="mt-4" variant="outline" loading={busy} loadingText="Working…" disabled={!file || disabled || indexing}>Upload to library</Button>
    <div aria-live="polite" className="mt-3 text-sm leading-6">
      {indexing && <p>Indexing {sync?.filename ?? "your document"}…</p>}
      {sync?.status === "COMPLETE" && !sync.failed && <p className="text-success">{sync.filename ?? "Document"} is ready.</p>}
      {sync?.status === "COMPLETE" && !!sync.failed && <p>Indexing finished with document errors. This file may not be searchable; try a plain-text version.</p>}
      {sync && ["FAILED", "STOPPED", "SYNC_REQUIRED", "CHECK_REQUIRED"].includes(sync.status) && <><p>{sync.status === "SYNC_REQUIRED" ? "Your file is stored, but indexing could not start." : "Indexing needs another check."}</p><Button variant="link" onClick={retrySync} disabled={busy || disabled}>Retry indexing check</Button></>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  </details>;
}
