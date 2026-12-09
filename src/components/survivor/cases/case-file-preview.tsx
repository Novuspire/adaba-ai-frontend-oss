"use client";
import { useEffect, useState } from "react";
import { loadCaseFile } from "@/features/cases/files";
import { Button } from "@/components/ui/button";
export function CaseFilePreview({ caseId, assetId, mime, name, reviewer = false }: { caseId: string; assetId: string; mime: string; name: string; reviewer?: boolean }) {
  const [url, setUrl] = useState(""), [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); let objectUrl = "";
    void loadCaseFile(caseId, assetId, controller.signal, reviewer).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); setError("");
    }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "File could not be loaded."); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [caseId, assetId, attempt, reviewer]);
  if (error) return <div role="alert" className="space-y-3 p-4 text-sm"><p>{error}</p><Button variant="outline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry file</Button></div>;
  if (!url) return <p role="status" className="p-4 text-sm text-muted-foreground">Loading file…</p>;
  // Never render active HTML, SVG or arbitrary uploaded content in this origin.
  if (["image/png", "image/jpeg", "image/webp", "image/gif"].includes(mime)) {
    // eslint-disable-next-line @next/next/no-img-element -- authenticated, temporary object URL
    return <img src={url} alt={name} className="max-h-[55vh] w-full object-contain" />;
  }
  if (mime === "application/pdf") return <div className="space-y-3 rounded-lg border border-border p-5"><p className="break-words text-sm font-medium">{name}</p><a href={url} download={name} className="text-sm font-semibold text-brand-primary underline underline-offset-4">Download PDF to view</a></div>;
  if (["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/x-m4a"].includes(mime)) return <audio controls src={url} className="w-full" />;
  if (["video/mp4", "video/webm"].includes(mime)) return <video controls src={url} className="max-h-[55vh] w-full" />;
  return <p className="p-4 text-sm text-muted-foreground">Preview is unavailable for this format. Use Download to open the original file.</p>;
}
