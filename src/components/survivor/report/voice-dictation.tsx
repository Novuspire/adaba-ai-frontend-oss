"use client";
import { TranscriptionProgress } from "@/components/survivor/transcription/transcription-progress";
import { useEffect, useRef, useState } from "react";
import { Microphone, Stop, CheckCircle } from "@phosphor-icons/react";
import { LiveWaveform } from "@/components/ui/live-waveform";
import { Button } from "@/components/ui/button";
import { recordingToWav, wavSections } from "@/lib/audio/wav";
import { browserApiRequest } from "@/lib/api/browser";
import { savedRecordingSchema, type SavedRecordingReceipt } from "@/features/transcription/api";
import type { ReportDraftInput } from "@/features/reports/schemas";

type RecordingUpload = { id: string; caseId: string; sections: Blob[]; jobs: Array<string | null> };
export function VoiceDictation({ onSaved, caseId, getDraftInput, onBusyChange, onClose }: {
  onSaved: (receipt: SavedRecordingReceipt) => void;
  caseId?: string;
  getDraftInput?: () => ReportDraftInput | undefined;
  onBusyChange?: (busy: boolean) => void;
  onClose?: () => void;
}) {
  const [reportId] = useState(() => caseId ?? crypto.randomUUID());
  const recorder = useRef<MediaRecorder | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const session = useRef<RecordingUpload | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving" | "saved">("idle");
  const [recording, setRecording] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const busy = ["starting", "recording", "saving"].includes(state);
  useEffect(() => { onBusyChange?.(busy); return () => onBusyChange?.(false); }, [busy, onBusyChange]);
  useEffect(() => {
    if (!busy) return;
    const protect = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [busy]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false; controller.current?.abort();
      const active = recorder.current;
      if (active) { active.onstop = null; if (active.state !== "inactive") active.stop(); active.stream.getTracks().forEach(track => track.stop()); }
    };
  }, []);
  async function save(blob: Blob) {
    const abort = new AbortController(); controller.current = abort;
    setState("saving"); setError("");
    try {
      if (!session.current) {
        const sections = await wavSections(await recordingToWav(blob));
        session.current = { id: crypto.randomUUID(), caseId: reportId, sections, jobs: sections.map(() => null) };
      }
      const current = session.current;
      for (let index = 0; index < current.sections.length; index++) {
        if (current.jobs[index]) continue;
        const query = new URLSearchParams({ recording_id: current.id, chunk_index: String(index) });
        query.set("case_id", current.caseId);
        const sent = await fetch("/api/transcriptions?" + query, { method: "POST", body: current.sections[index], headers: { "Content-Type": "audio/wav" }, signal: abort.signal });
        const upload = await sent.json() as { id?: string; message?: string };
        if (!sent.ok || !upload.id) throw new Error(upload.message ?? "The recording could not upload. Please retry.");
        current.jobs[index] = upload.id;
      }
      const receipt = savedRecordingSchema.parse(await browserApiRequest(`/api/transcriptions/recordings/${current.id}/complete`, {
        method: "POST", signal: abort.signal,
        body: JSON.stringify({ time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, section_count: current.sections.length, case_id: current.caseId, draft: getDraftInput?.() ?? null }),
      }));
      if (!mounted.current) return;
      onSaved(receipt);
      setState("saved");
    } catch (cause) {
      if (!abort.signal.aborted && mounted.current) {
        setError(cause instanceof Error ? cause.message : "Your recording could not finish saving. Please retry.");
        setState("idle");
      }
    }
  }
  async function start() {
    setError(""); setState("starting");
    try {
      await browserApiRequest("/api/case-consents/transcription", {
        method: "POST",
        body: JSON.stringify({ caseId: reportId }),
      });
    } catch (cause) {
      setState("idle");
      setError(cause instanceof Error ? cause.message : "Consent could not be saved. You can type your story.");
      return;
    }
    if (!mounted.current) return;
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach(track => track.stop()); return; }
      const capture = stream;
      const active = new MediaRecorder(capture);
      recorder.current = active;
      const chunks: Blob[] = [];
      active.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      active.onstop = () => {
        capture.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunks, { type: active.mimeType });
        setRecording(blob); session.current = null; void save(blob);
      };
      active.start(); setState("recording");
    } catch { stream?.getTracks().forEach(track => track.stop()); setState("idle"); setError("Microphone access could not start. Check browser permissions or type your story."); }
  }
  if (state === "saved") return <div className="space-y-4">
    <p role="status" className="flex items-center gap-2 font-semibold text-brand-primary"><CheckCircle aria-hidden className="size-5" />Recording saved</p>
    <p className="text-sm leading-6 text-muted-foreground">You can leave now. Your transcript will be waiting in My Testimony when it’s ready.</p>
    <Button type="button" className="w-full" onClick={onClose}>Done</Button>
  </div>;
  return <div className="space-y-3">
    <p className="text-xs leading-5 text-muted-foreground">AI transcribes your recording after it’s saved.</p>
    <Button type="button" className="w-full" variant={state === "recording" ? "default" : "outline"} disabled={state === "starting" || state === "saving"} onClick={() => state === "recording" ? recorder.current?.stop() : void start()}>
      {state === "recording" ? <Stop aria-hidden /> : <Microphone aria-hidden />}
      {state === "recording" ? "Stop and transcribe" : state === "saving" ? "Saving your recording…" : state === "starting" ? "Opening microphone…" : "Agree and start recording"}
    </Button>
    <div className="rounded-lg bg-brand-blue-surface/40 px-3 text-brand-primary"><LiveWaveform active={state === "recording"} height={48} /></div>
    {state === "saving" ? <TranscriptionProgress phase="uploading" /> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {recording && error ? <Button type="button" variant="outline" disabled={busy} onClick={() => void save(recording)}>Retry saving</Button> : null}
  </div>;
}
