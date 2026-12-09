"use client";
import { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, Paperclip, X, CheckCircle2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { categories, detailSchema, type Dashboard } from "@/features/feedback/schemas";
import { feedbackRequest } from "@/features/feedback/client";

export function ReportFeedbackButton({ dashboard, placement = "header" }: { dashboard: Dashboard; placement?: "header" | "page" }) {
  const formId = useId();
  const onPage = placement === "page";
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", description: "", category: "bug" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [success, setSuccess] = useState<{ reference: string; id: string } | null>(null);
  const requestId = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const home = dashboard === "lawyer" ? "legal" : dashboard;
  function chooseFiles(chosen: File[]) {
    const next = [...files, ...chosen];
    if (next.length > 3 || next.some(f => f.size > 2 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(f.type)) || next.reduce((n, f) => n + f.size, 0) > 4 * 1024 * 1024) {
      setError("Choose up to three PNG, JPEG or WebP images: 2 MB each, 4 MB combined."); return;
    }
    setError(""); setFiles(next); requestId.current = null;
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const data = new FormData(event.currentTarget);
    requestId.current ??= crypto.randomUUID();
    const body = new FormData();
    body.set("metadata", JSON.stringify({ request_id: requestId.current, title: data.get("title"), description: data.get("description"), category: data.get("category"), dashboard, page_path: pathname }));
    for (const file of files) body.append("screenshots", file);
    setBusy(true); setError("");
    try {
      const ticket = detailSchema.parse(await feedbackRequest("", { method: "POST", body }));
      setSuccess(ticket); setDraft({ title: "", description: "", category: "bug" }); setFiles([]); requestId.current = null; formRef.current?.reset();
      window.dispatchEvent(new Event("feedback-submitted"));
    } catch (e) { setError(e instanceof Error ? e.message : "Feedback could not be submitted. Please retry."); }
    finally { setBusy(false); }
  }
  return <>
    <Button type="button" variant={onPage ? "default" : "outline"} size={onPage ? "default" : "sm"} className={onPage ? "min-h-11 flex-1 px-5 sm:flex-none" : undefined} aria-label="Report an issue" onClick={() => { setOpen(true); setSuccess(null); }}><MessageSquarePlus aria-hidden="true" /><span className={onPage ? undefined : "hidden md:inline"}>Report an issue</span></Button>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 sm:max-w-xl" showCloseButton={!busy}>
        <DialogTitle className="font-heading text-xl font-semibold">{success ? "Feedback received" : "Report an issue"}</DialogTitle>
        <DialogDescription>{success ? "You can follow progress and reply in My feedback." : "Tell us what happened and what you expected."}</DialogDescription>
        {success ? <motion.div initial={{ opacity: reduced ? 1 : 0.5 }} animate={{ opacity: 1 }} className="space-y-5 py-3"><CheckCircle2 aria-hidden="true" className="size-9 text-success" /><p className="font-mono text-lg">{success.reference}</p><Button render={<Link href={`/${home}/feedback?scope=mine&ticket=${success.id}`} onClick={() => setOpen(false)} />} nativeButton={false} role="link">View feedback</Button></motion.div> :
          <form ref={formRef} onSubmit={submit} onChange={() => { requestId.current = null; }} className="space-y-5">
            <fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
              <div className="space-y-2"><label htmlFor={`feedback-category-${formId}`} className="block font-medium">Category</label><select id={`feedback-category-${formId}`} name="category" className="h-11 w-full rounded-lg border bg-card px-3 focus-visible:outline-brand-primary" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}>{Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
              <div className="space-y-2"><label htmlFor={`feedback-title-${formId}`} className="block font-medium">Title</label><Input id={`feedback-title-${formId}`} name="title" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} required minLength={3} maxLength={160} placeholder="A short description of the issue" /></div>
              <div className="space-y-2"><label htmlFor={`feedback-message-${formId}`} className="block font-medium">What happened?</label><Textarea id={`feedback-message-${formId}`} name="description" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} required minLength={10} maxLength={6000} rows={5} placeholder="What were you trying to do? What happened instead?" /></div>
              <div className="space-y-2"><label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed p-3 text-brand-primary focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"><Paperclip className="size-4" aria-hidden="true" />Add screenshots <span className="text-muted-foreground">(optional)</span><input aria-label="Add screenshots" type="file" multiple accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={e => { chooseFiles(Array.from(e.target.files || [])); e.target.value = ""; }} /></label><p className="text-xs text-muted-foreground">Up to 3 images · 2 MB each · 4 MB combined. Remove private case details before attaching.</p>
                {files.map((file, i) => <div key={`${file.name}-${i}`} className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2"><span className="min-w-0 flex-1 truncate text-sm">{file.name}</span><button type="button" aria-label={`Remove ${file.name}`} className="flex size-9 items-center justify-center rounded-md hover:bg-card" onClick={() => { setFiles(files.filter((_, index) => i !== index)); requestId.current = null; }}><X className="size-4" /></button></div>)}
              </div>
            </fieldset>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex items-center justify-between gap-3 border-t pt-4"><Link href={`/${home}/feedback?scope=mine`} aria-disabled={busy} onClick={event => { if (busy) { event.preventDefault(); return; } setOpen(false); }} className="text-sm text-brand-primary underline underline-offset-4">My feedback</Link><Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit feedback"}</Button></div>
          </form>}
      </DialogContent>
    </Dialog>
  </>;
}
