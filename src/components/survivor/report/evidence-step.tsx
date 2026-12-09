"use client";

import { useRouter } from "next/navigation";
import type { Case } from "@/features/cases/types";
import { postCaseSubmission } from "@/features/cases/api";
import { postEvidence, removeEvidence, saveEvidenceContext } from "@/features/evidence/api";
import type { Evidence } from "@/features/evidence/types";
import {
  type ChangeEvent,
  type DragEvent,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { useForm } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  CloudArrowUp,
  File as FileIcon,
  LinkSimple,
  Trash,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWizardAutosave, useWizardValue } from "./wizard-draft";
import { ApiError } from "@/lib/api/client";
import { ReportSubmittedDialog } from "@/components/survivor/report/report-submitted-dialog";

type EvidenceLinkForm = {
  evidenceUrl: string;
};

type EvidenceItem = {
  record?: Evidence;
  file?: File;
  saved: boolean;
  context: string;
  savedContext?: string;
  id: string;
  kind: "file" | "link";
  name: string;
  size?: number;
};

const ENTRANCE_EASE = [0.23, 1, 0.32, 1] as const;
const MAX_CONTEXT_LENGTH = 1000;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function EvidenceStep({ report, onSaved, onCancel }: {
  report: Case; onSaved?: (evidence: Evidence[]) => void; onCancel?: () => void;
}) {
  const supplemental = Boolean(onSaved);
  const Heading = supplemental ? "h2" : "h1";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [progress, setProgress] = useState("");
  const reduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useWizardValue<EvidenceItem[]>(`evidence:${report.id}:${supplemental}`, () => (supplemental ? [] : report.evidences).map((item) => ({
    id: item.id, saved: true, record: item, savedContext: item.context ?? "", context: item.context ?? "",
    kind: item.variant === "link" ? "link" : "file",
    name: item.media?.original_filename ?? item.link ?? "Evidence",
    size: item.media?.size_bytes ?? undefined,
  })));
  const receipts = useRef(new Map(items.flatMap(item => item.record ? [[item.id, item.record] as const] : [])));
  const attempted = useRef(new Set<string>());
  const [urlDraft, setUrlDraft] = useWizardValue(`evidence-url:${report.id}`, () => "");
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<EvidenceLinkForm>({
    defaultValues: { evidenceUrl: urlDraft },
  });

  const revision = JSON.stringify({ items: items.map(({id,context,kind,name}) => ({id,context,kind,name})), urlDraft });
  const autosave = useWizardAutosave({ revision, enabled: !supplemental && !submitted,
    initialSavedRevision: items.some(item => !item.saved || item.context !== (item.savedContext ?? "")) || urlDraft ? "" : revision,
    save: async () => {
      for (const item of items) {
        let saved = receipts.current.get(item.id);
        if (!saved) {
          attempted.current.add(item.id);
          saved = await postEvidence(report.id, { client_id: item.id, file: item.file,
            ...(item.kind === "link" ? {link:item.name,variant:"link" as const} : {}),
            // Keep the creation request identical on retry; later edits use PATCH.
            context: supplemental ? item.context || undefined : undefined });
          receipts.current.set(item.id, saved);
          const receipt = saved;
          setItems(current => current.map(value => value.id === item.id ? {...value,saved:true,file:undefined,record:receipt,savedContext:receipt.context ?? ""} : value));
        }
        if (!supplemental && item.context !== (saved.context ?? "")) {
          saved = await saveEvidenceContext(report.id, saved.id, item.context, saved.context ?? "");
          receipts.current.set(item.id, saved);
          const receipt = saved;
          setItems(current => current.map(value => value.id === item.id ? {...value,record:receipt,savedContext:receipt.context ?? ""} : value));
        }
      }
      if (urlDraft.trim()) throw new Error("Choose Add link to save this link, or clear the link field.");
    },
  });

  const addFiles = (files: File[]) => {
    if (busy || files.length === 0) return;
    if (files.some(file => file.size === 0 || file.size > 10 * 1024 * 1024)) {
      setSaveError("Choose non-empty evidence files up to 10 MB each.");
      return;
    }

    setItems((currentItems) => [
      ...currentItems,
      ...files.map((file) => ({
        file, saved: false,
        context: "",
        id: crypto.randomUUID(),
        kind: "file" as const,
        name: file.name,
        size: file.size,
      })),
    ]);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const addLink = ({ evidenceUrl }: EvidenceLinkForm) => {
    const normalizedUrl = evidenceUrl.trim();
    if (!normalizedUrl) return;

    setItems((currentItems) => [
      ...currentItems,
      {
        context: "",
        id: crypto.randomUUID(),
        saved: false,
        kind: "link",
        name: normalizedUrl,
      },
    ]);
    reset();
    setUrlDraft("");
  };

  const updateContext = (id: string, context: string) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id ? { ...item, context } : item,
      ),
    );
  };

  const removeItem = async (id: string) => {
    if (busy || autosave.saving || submitted) return;
    const item = items.find(value => value.id === id);
    setSaveError(null);
    if (item?.saved || attempted.current.has(id)) {
      setBusy(true);
      try { await removeEvidence(report.id, receipts.current.get(id)?.id ?? id); receipts.current.delete(id); }
      catch (error) { if (!(error instanceof ApiError && error.status === 404)) { setSaveError("We couldn’t remove this saved item. Please try again."); return; } }
      finally { setBusy(false); }
    }
    setItems(current => current.filter(value => value.id !== id));
  };

  const finish = async (submit: boolean) => {
    if (busy || submitted) return;
    setBusy(true);
    setSaveError(null);
    try {
      await autosave.flush();
      const records = [...receipts.current.values()];
      if (onSaved) {
        onSaved(records);
        router.refresh();
        return;
      }
      if (submit) {
        setProgress("Submitting your report…");
        await postCaseSubmission(report.id);
        setSubmitted(true);
        return;
      }
      router.push(`/survivor/cases/${report.id}`);
      router.refresh();
    } catch {
      setSaveError(supplemental ? "We couldn’t save all your evidence. Saved items are kept; please try again." : "We couldn’t finish saving your report. Saved items are kept; please try again.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  return (
    <motion.section
      aria-labelledby="evidence-step-title"
      initial={
        reduceMotion
          ? { opacity: 0.9 }
          : { opacity: 0.86, transform: "translate3d(0, 10px, 0)" }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={{ duration: reduceMotion ? 0.15 : 0.42, ease: ENTRANCE_EASE }}
      className="mx-auto flex min-w-0 w-full max-w-[784px] flex-1 flex-col"
    >
      <div className="grid items-center gap-4 sm:grid-cols-[240px_1px_1fr] sm:gap-7">
        <Heading
          id="evidence-step-title"
          className="max-w-[12ch] text-balance font-heading text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] text-brand-primary"
        >
          Add supporting evidence
        </Heading>
        <span
          aria-hidden="true"
          className="hidden h-[68px] w-px bg-border sm:block"
        />
        <p className="max-w-[63ch] text-sm leading-6 text-muted-foreground">{supplemental ? "Add files or links to this report. Your existing evidence stays in the case." : <>
          Screenshots, messages, videos, or links. This step is optional—you
          can also add evidence later from your dashboard.
        </>}
        </p>
      </div>

      {saveError && <p role="alert" className="mt-4 text-sm text-destructive">{saveError}</p>}
      {!supplemental && <p role="status" className="mt-4 text-sm text-muted-foreground">{autosave.saving ? "Saving your evidence…" : autosave.error || (autosave.state === "idle" && !autosave.dirty ? "Evidence saves automatically." : autosave.dirty ? "Changes waiting to save." : "Your evidence is saved to this draft.")}{autosave.state === "error" ? <Button type="button" variant="ghost" size="sm" onClick={() => void autosave.flush().catch(() => {})}>Retry save</Button> : null}</p>}
      {progress && <p role="status" className="mt-4 text-sm text-muted-foreground">{progress}</p>}
      <fieldset disabled={busy || submitted} className="contents min-w-0">
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className={
          isDragging
            ? "mt-6 flex min-h-[196px] flex-col items-center justify-center rounded-[10px] border-2 border-dashed border-brand-primary bg-brand-blue-surface/80 px-5 text-center transition-colors"
            : "mt-6 flex min-h-[196px] flex-col items-center justify-center rounded-[10px] border-2 border-dashed border-brand-interactive/35 bg-card/55 px-5 text-center transition-colors"
        }
      >
        <CloudArrowUp
          aria-hidden="true"
          className="size-9 text-brand-primary"
        />
        <p className="mt-2 font-heading text-base font-semibold text-brand-primary-dark">
          Drag &amp; drop files here
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
          Images · Videos · PDFs · Audio · Screenshots
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.pdf"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose evidence files"
        />
        <Button
          type="button"
          variant="outline"
          className="mt-4 bg-card"
          onClick={() => fileInputRef.current?.click()}
        >
          <CloudArrowUp data-icon="inline-start" aria-hidden="true" />
          Browse files
        </Button>
      </div>

      <form
        onSubmit={handleSubmit(addLink)}
        noValidate
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <div className="relative">
            <LinkSimple
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="url"
              aria-label="Evidence URL or social media link"
              aria-invalid={Boolean(errors.evidenceUrl)}
              aria-describedby={errors.evidenceUrl ? "evidence-url-error" : undefined}
              placeholder="Paste a URL or social media link"
              {...register("evidenceUrl", {
                required: "Enter a link before selecting Add link.",
                onChange: event => setUrlDraft(event.target.value),
                validate: (value) => {
                  try {
                    const url = new URL(value);
                    return ["http:", "https:"].includes(url.protocol)
                      ? true
                      : "Enter a complete web link beginning with http:// or https://.";
                  } catch {
                    return "Enter a complete web link beginning with http:// or https://.";
                  }
                },
              })}
              className="pl-10"
            />
          </div>
          {errors.evidenceUrl && (
            <p
              id="evidence-url-error"
              role="alert"
              className="mt-2 text-xs font-medium text-destructive"
            >
              {errors.evidenceUrl.message}
            </p>
          )}
        </div>
        <Button type="submit" variant="outline" className="bg-card sm:min-w-28">
          Add link
        </Button>
      </form>

      <section className="mt-6 min-w-0" aria-labelledby="uploaded-evidence-title">
        <div className="flex items-end justify-between border-b border-border pb-2">
          <h2
            id="uploaded-evidence-title"
            className="font-heading text-base font-semibold text-brand-primary"
          >
            Added evidence
          </h2>
          <p aria-live="polite" className="text-xs font-medium uppercase tracking-[0.06em] text-brand-primary">
            {items.length} {items.length === 1 ? "item" : "items"} total
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-b-[10px] border-x border-b border-border bg-card/70 px-5 py-7 text-center text-sm text-muted-foreground">
            No evidence added yet.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="min-w-0 rounded-[10px] border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-[8px] bg-brand-blue-surface text-brand-primary">
                    {item.kind === "file" ? (
                      <FileIcon aria-hidden="true" className="size-6" />
                    ) : (
                      <LinkSimple aria-hidden="true" className="size-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-primary">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.size ? `${formatFileSize(item.size)} · ` : ""}
                      {item.saved && item.context === (item.savedContext ?? "") ? "Saved" : supplemental ? "Selected · saved when you continue" : "Waiting to save"}
                    </p>
                  </div>
                  <div className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:flex ${item.saved && item.context === (item.savedContext ?? "") ? "bg-success text-white" : "bg-brand-blue-surface text-brand-primary"}`}>
                    <CheckCircle aria-hidden="true" weight="fill" />
                    {item.saved && item.context === (item.savedContext ?? "") ? "Saved" : "Waiting to save"}
                  </div>
                  {(!supplemental || !item.saved) && <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    disabled={autosave.saving}
                    onClick={() => removeItem(item.id)}
                    className="flex size-10 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash aria-hidden="true" className="size-5" />
                  </button>}
                </div>

                <label
                  htmlFor={`evidence-context-${item.id}`}
                  className="mt-3 block text-sm font-medium text-brand-primary"
                >
                  Add context <span className="font-normal">(optional)</span>
                </label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Briefly explain what this shows, when it was captured, or why
                  it matters.
                </p>
                <textarea
                  id={`evidence-context-${item.id}`}
                  value={item.context}
                  readOnly={supplemental && item.saved}
                  maxLength={MAX_CONTEXT_LENGTH}
                  onChange={(event) => updateContext(item.id, event.target.value)}
                  placeholder="Add context for your legal team…"
                  rows={2}
                  className="mt-2 min-h-[64px] min-w-0 w-full resize-y rounded-[8px] border border-input bg-card px-3 py-2 text-sm leading-5 text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
                <p className="mt-1 text-right text-[0.6875rem] tabular-nums text-muted-foreground">
                  {item.context.length}/{MAX_CONTEXT_LENGTH.toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      </fieldset>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pb-8">
        {supplemental ? <>
          <Button type="button" variant="outline" disabled={busy} onClick={() => {
            if (items.some(item => !item.saved) && !window.confirm("Discard the evidence you haven’t saved?")) return;
            if (items.some(item => item.record)) onSaved?.(items.flatMap(item => item.record ? [item.record] : []));
            else onCancel?.();
          }}>Cancel</Button>
          <Button type="button" disabled={busy || !items.length} loading={busy} loadingText="Saving…" onClick={() => void finish(false)}>Save evidence</Button>
        </> : <>
        <Button type="button" variant="outline" disabled={busy || submitted} onClick={() => {
          setBusy(true); setSaveError(null);
          void autosave.flush().then(() => { router.push(`/survivor/reports/new/timeline?caseId=${report.id}`); router.refresh(); })
            .catch(() => setSaveError("Your latest changes haven’t saved. They are still here; please retry before going back."))
            .finally(() => setBusy(false));
        }}><ArrowLeft data-icon="inline-start" aria-hidden="true" />Back</Button>
        <div className="ml-auto flex flex-wrap gap-3">
          <Button data-save-exit type="button" variant="outline" disabled={busy || submitted} onClick={() => void finish(false)}>
            Save draft and exit
          </Button>
          <Button type="button" disabled={busy || submitted} loading={busy} loadingText="Saving…" onClick={() => void finish(true)}>
            Submit report<ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
        </>}
      </div>
      <ReportSubmittedDialog open={submitted} sharingAllowed={report.lawyer_sharing_allowed} onProceed={() => {
        router.replace("/survivor/dashboard");
        router.refresh();
      }} />
    </motion.section>
  );
}
