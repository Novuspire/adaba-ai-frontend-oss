"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";

type Document = { key: string; name: string };
export function DocumentList({ disabled }: { disabled: boolean }) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function refresh() {
    setBusy(true); setError("");
    try {
      const result = await browserApiRequest<{ documents: Document[] }>("/api/rag/demo", { method: "POST", body: JSON.stringify({ action: "list" }), signal: AbortSignal.timeout(95_000) });
      setDocuments(result.documents); setLoaded(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load documents."); }
    finally { setBusy(false); }
  }
  async function remove(key: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await browserApiRequest<{ status: string; deleted: boolean }>("/api/rag/demo", { method: "POST", body: JSON.stringify({ action: "delete", key }), signal: AbortSignal.timeout(95_000) });
      if (!result.deleted) throw new Error("The document could not be removed.");
      setDocuments((items) => items.filter((item) => item.key !== key));
      setConfirmKey(null);
      setMessage(result.status === "SYNC_REQUIRED" ? "Removed from demo answers. Index cleanup is pending; use Retry index cleanup." : "Removed from demo answers. AWS index cleanup is running.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not remove the document."); }
    finally { setBusy(false); }
  }
  async function sync() {
    setBusy(true); setError("");
    try {
      await browserApiRequest("/api/rag/demo", { method: "POST", body: JSON.stringify({ action: "sync" }), signal: AbortSignal.timeout(95_000) });
      setMessage("AWS index cleanup is running.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not start cleanup."); }
    finally { setBusy(false); }
  }
  return <details className="mt-5 border-t border-border pt-5">
    <summary className="cursor-pointer font-heading text-sm font-semibold text-brand-primary">Manage documents</summary>
    <Button className="mt-3" variant="ghost" disabled={disabled || busy} onClick={refresh}>{busy ? "Working…" : loaded ? "Refresh documents" : "Show documents"}</Button>
    {loaded && !documents.length && <p className="mt-3 text-sm text-muted-foreground">No documents.</p>}
    <ul className="divide-y divide-border">{documents.map((doc) => <li key={doc.key} className="py-3">
      <div className="flex items-center justify-between gap-3"><span className="min-w-0 break-all text-sm">{doc.name}</span><Button variant="ghost" disabled={disabled || busy} onClick={() => setConfirmKey(doc.key)} aria-label={`Delete ${doc.name}`}>Delete</Button></div>
      {confirmKey === doc.key && <div className="mt-2 text-sm"><p>Remove this document from the library?</p><div className="mt-2 flex gap-2"><Button variant="destructive" disabled={disabled || busy} onClick={() => remove(doc.key)}>Confirm delete</Button><Button variant="ghost" disabled={busy} onClick={() => setConfirmKey(null)}>Cancel</Button></div></div>}
    </li>)}</ul>
    <div aria-live="polite">{message && <p className="mt-3 text-sm text-muted-foreground">{message}</p>}{message.includes("pending") && <Button variant="link" disabled={busy || disabled} onClick={sync}>Retry index cleanup</Button>}{error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}</div>
  </details>;
}
