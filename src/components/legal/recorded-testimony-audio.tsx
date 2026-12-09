"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function RecordedTestimonyAudio({ caseId, sectionId, label }: { caseId: string; sectionId: string; label: string }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const objectUrl = useRef("");
  useEffect(() => () => {
    controller.current?.abort();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);
  async function load() {
    if (loading) return;
    setLoading(true); setError("");
    controller.current = new AbortController();
    try {
      const response = await fetch(`/api/legal/cases/${caseId}/recordings/${sectionId}`, { cache: "no-store", signal: controller.current.signal });
      if (!response.ok) throw new Error("This audio could not be loaded. Please retry.");
      const blob = await response.blob();
      if (controller.current.signal.aborted) return;
      objectUrl.current = URL.createObjectURL(blob);
      setUrl(objectUrl.current);
    } catch (failure) {
      if (!controller.current?.signal.aborted) setError(failure instanceof Error ? failure.message : "Audio could not be loaded.");
    } finally { if (!controller.current?.signal.aborted) setLoading(false); }
  }
  return <div className="space-y-3 rounded-xl border border-border bg-brand-blue-surface/30 p-4">
    <p className="text-sm font-semibold">{label}</p>
    {url ? <><audio aria-label={label} controls preload="metadata" src={url} className="w-full" onError={() => setError("Audio playback failed. Download the audio to try another player.")} /><a href={url} download={`recording-${sectionId}.wav`} className="text-sm font-semibold text-brand-primary underline underline-offset-4">Download {label.toLowerCase()}</a></> : <Button variant="outline" size="sm" disabled={loading} onClick={() => void load()}>{loading ? "Loading audio…" : `Load ${label.toLowerCase()}`}</Button>}
    {error ? <p role="alert" className="text-sm text-muted-foreground">{error}</p> : null}
  </div>;
}
