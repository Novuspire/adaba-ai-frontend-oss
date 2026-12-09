"use client";

import { useState, type FormEvent } from "react";
import { JurisdictionFields } from "@/components/library/jurisdiction-fields";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";

export const librarySettingsPath = "/api/library/references/settings";
export type LibrarySettings = { default_jurisdiction: string | null };

export function LibraryJurisdictionDefault({
  value, loading, onSaved,
}: {
  value: string;
  loading: boolean;
  onSaved: (settings: LibrarySettings) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const input = draft ?? value;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const settings = await browserApiRequest<LibrarySettings>(librarySettingsPath, {
        method: "PATCH",
        body: JSON.stringify({ default_jurisdiction: input.trim() || null }),
      });
      onSaved(settings);
      setDraft(null);
      setMessage(settings.default_jurisdiction ? "Default jurisdiction saved." : "Default jurisdiction cleared.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the default. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-2 rounded-xl border border-organisation-line bg-organisation-surface px-4 py-4 sm:px-5">
      <div className="flex max-w-3xl flex-wrap items-end gap-3">
        <JurisdictionFields label="Default jurisdiction" value={input} className="w-full sm:min-w-0 sm:flex-1"
          disabled={loading || busy} onChange={next => {
            setDraft(next);
            setMessage("");
          }} />
        <Button type="submit" size="lg" disabled={loading || busy || input.trim() === value}>Save default</Button>
      </div>
      <p className="text-sm text-organisation-muted">Prefills the jurisdiction when you upload a file.</p>
      {message ? <p role="status" className="text-sm text-organisation-muted">{message}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
