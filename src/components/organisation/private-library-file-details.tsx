"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JurisdictionFields } from "@/components/library/jurisdiction-fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { browserApiRequest } from "@/lib/api/browser";
import type { ReferenceDetails } from "@/features/library/schema";

export const privateFilesPath = "/api/library/references/provider-documents";

export function PrivateLibraryFileDetails({
  id, title, useForTriage, sourceDetails, jurisdictionOverride, defaultJurisdiction, uploadBusy, onUploadWithDetails, onSaved, onRemoved,
}: {
  id: string;
  title: string | null | undefined;
  useForTriage: boolean | null | undefined;
  sourceDetails: ReferenceDetails | null | undefined;
  jurisdictionOverride: string | null | undefined;
  defaultJurisdiction: string;
  uploadBusy: boolean;
  onUploadWithDetails: () => void;
  onSaved: () => Promise<void>;
  onRemoved: () => void;
}) {
  const fieldId = useId();
  const [displayTitle, setDisplayTitle] = useState(title ?? "");
  const [jurisdictionDraft, setJurisdictionDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const path = `${privateFilesPath}?${new URLSearchParams({ document_id: id })}`;
  const changed = displayTitle.trim() !== (title ?? "");
  const uploadJurisdiction = sourceDetails?.jurisdiction ?? "";
  const jurisdiction = jurisdictionDraft ?? jurisdictionOverride ?? uploadJurisdiction;
  const jurisdictionToSave = jurisdiction.trim() === uploadJurisdiction ? null : jurisdiction.trim() || null;
  const hasTriageSettings = typeof useForTriage === "boolean";
  const referenceMaterial = sourceDetails?.source_type === "template" || sourceDetails?.source_type === "resource";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !changed) return;
    await update({ display_title: displayTitle.trim() || null }, "Title saved.");
  }

  async function update(
    payload: { display_title: string | null } | { use_for_triage: boolean } | { jurisdiction_override: string | null },
    success: string,
  ) {
    if (busy) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await browserApiRequest(path, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await onSaved();
      setMessage(success);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the change. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await browserApiRequest(path, { method: "DELETE" });
      onRemoved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not confirm removal. Refresh files before trying again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 border-t border-organisation-line px-4 py-4 sm:px-5">
      <form onSubmit={save} className="max-w-lg space-y-1.5">
        <label className="block text-sm font-medium" htmlFor={fieldId}>Display title</label>
        <div className="flex flex-wrap items-center gap-2">
          <Input id={fieldId} value={displayTitle} maxLength={200} disabled={busy} className="min-w-0 flex-1 basis-44"
            onChange={event => setDisplayTitle(event.target.value)} />
          <Button type="submit" size="sm" disabled={!changed || busy}>Save title</Button>
        </div>
      </form>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-organisation-muted">Jurisdiction</dt>
          <dd className="mt-0.5 wrap-anywhere font-medium text-organisation-ink">{jurisdictionOverride || sourceDetails?.jurisdiction || "Not set"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-organisation-muted">Version or edition</dt>
          <dd className="mt-0.5 wrap-anywhere font-medium text-organisation-ink">{sourceDetails?.source_version || "Not set"}</dd>
        </div>
      </dl>
      {sourceDetails ? (
        <form className="max-w-3xl" onSubmit={async event => {
          event.preventDefault();
          if (busy || jurisdictionToSave === (jurisdictionOverride ?? null)) return;
          if (await update({ jurisdiction_override: jurisdictionToSave }, "Jurisdiction saved.")) setJurisdictionDraft(null);
        }}>
          <div className="flex flex-wrap items-end gap-3">
            <JurisdictionFields label="Jurisdiction override" value={jurisdiction} className="w-full sm:min-w-0 sm:flex-1"
              disabled={busy} emptyLabel={`Use uploaded jurisdiction (${uploadJurisdiction})`} onChange={setJurisdictionDraft} />
            <Button type="submit" size="lg" variant="soft-outline"
              disabled={busy || jurisdictionToSave === (jurisdictionOverride ?? null)}>Save jurisdiction</Button>
          </div>
        </form>
      ) : null}
      {hasTriageSettings ? (
        <label className="flex w-fit items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-4 accent-brand-primary" checked={useForTriage} disabled={busy}
            onChange={event => {
              const enabled = event.target.checked;
              void update({ use_for_triage: enabled }, enabled ? "Enabled for case triage." : "Paused for case triage.");
            }} />
          Use for case triage
        </label>
      ) : referenceMaterial ? (
        <p className="text-sm text-organisation-muted">{sourceDetails?.source_type === "template"
          ? "Drafting templates are kept separately from sources used for case triage."
          : "Background resources are available for research. Case triage uses indexed legal sources."}</p>
      ) : sourceDetails ? (
        <p className="text-sm text-organisation-muted">Case triage will skip this file until its indexed source details are verified.</p>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-organisation-muted">
            Upload a copy to add its jurisdiction and version for case triage.
          </p>
          {defaultJurisdiction ? (
            <p className="text-sm text-organisation-muted">
              The upload form will start with <strong>{defaultJurisdiction}</strong>. Confirm the jurisdiction and enter the version shown on the document.
            </p>
          ) : null}
          <Button type="button" variant="soft-outline" size="sm" disabled={busy || uploadBusy} onClick={onUploadWithDetails}>
            Upload with source details
          </Button>
        </div>
      )}
      {message ? <p role="status" className="text-sm text-organisation-muted">{message}</p> : null}
      {error && !confirm ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="border-t border-organisation-line pt-3">
        <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => {
          setError("");
          setMessage("");
          setConfirm(true);
        }}>Remove file</Button>
      </div>
      <Dialog open={confirm} onOpenChange={open => { if (!busy) setConfirm(open); }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Remove this file?</DialogTitle>
            <DialogDescription>
              This deletes the file from the private knowledge base. Search results update during the next sync.
            </DialogDescription>
          </DialogHeader>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button variant="soft-outline" disabled={busy} onClick={() => { setError(""); setConfirm(false); }}>Cancel</Button>
            <Button variant="destructive" loading={busy} onClick={() => void remove()}>Remove from library</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
