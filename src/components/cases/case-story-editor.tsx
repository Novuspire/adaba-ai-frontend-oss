"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { storySchema } from "@/features/story/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function CaseStoryEditor({ caseId, readOnly = false, showCurrent = false, onDirtyChange }: { caseId: string; readOnly?: boolean; showCurrent?: boolean; onDirtyChange?: (dirty: boolean) => void }) {
  const router = useRouter();
  const client = useQueryClient();
  const key = ["case-story", caseId];
  const query = useQuery({ queryKey: key, queryFn: async ({ signal }) => storySchema.parse(await browserApiRequest(`/api/cases/${caseId}/story`, { signal })), refetchOnWindowFocus: false });
  const [editor, setEditor] = useState<{ text: string; kind: "addition" | "correction"; version: number; base: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { onDirtyChange?.(editor !== null); return () => onDirtyChange?.(false); }, [editor, onDirtyChange]);
  useEffect(() => {
    if (!editor) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [editor]);
  async function save(confirm: boolean) {
    if (!editor || busy) return;
    const text = editor.kind === "addition" ? [editor.base.trim(), editor.text.trim()].filter(Boolean).join("\n\n") : editor.text.trim();
    if (!text || text.length > 30000) { setError("Keep your story between 1 and 30,000 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const data = storySchema.parse(await browserApiRequest(`/api/cases/${caseId}/story`, { method: "PUT", body: JSON.stringify({ expected_version: editor.version, text, kind: editor.kind, confirm }) }));
      client.setQueryData(key, data);
      await client.invalidateQueries({ queryKey: ["testimony-workspace", caseId] });
      setEditor(null);
      setNotice(confirm ? "Your updated story has been confirmed and shared with the case team." : "Draft saved. Only you can see these changes until you confirm them.");
      if (confirm) router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Your changes could not be saved. Your words are still here; please retry."); }
    finally { setBusy(false); }
  }
  if (query.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading story history…</p>;
  if (query.isError || !query.data) return <div role="alert" className="space-y-3"><p className="text-sm">Story updates could not be loaded.</p><Button variant="outline" onClick={() => void query.refetch()}>Retry story updates</Button></div>;
  const data = query.data;
  const editable = data.can_edit && !readOnly;
  return <section aria-label="Story updates" className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-heading text-base font-semibold">{readOnly ? "Story history" : "Your story can grow over time"}</h3>{!readOnly ? <p className="mt-1 text-sm text-muted-foreground">Add what you remember, or correct a detail. Earlier versions are kept.</p> : null}</div>
      {editable && !editor && data.pending_text === null ? <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setEditor({ text: "", kind: "addition", version: data.version, base: data.current_text })}>Add to my story</Button><Button variant="ghost" onClick={() => setEditor({ text: data.current_text, kind: "correction", version: data.version, base: data.current_text })}>Correct something</Button></div> : null}
    </div>
    {editable && data.pending_text !== null && !editor ? <div className="rounded-lg border border-border bg-brand-blue-surface/40 p-4"><p className="text-sm">You have a private draft to finish.</p><Button className="mt-3" variant="outline" onClick={() => setEditor({ text: data.pending_text!, kind: "correction", version: data.version, base: data.current_text })}>Continue my draft</Button></div> : null}
    {showCurrent && data.current_text ? <p className="whitespace-pre-wrap break-words text-sm leading-7">{data.current_text}</p> : null}
    {editor ? <form onSubmit={(event) => { event.preventDefault(); void save(true); }} className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5"><fieldset disabled={busy} className="space-y-3"><label htmlFor="story-update" className="block text-sm font-semibold">{editor.kind === "addition" ? "What else would you like to add?" : "Review and update your story"}</label><Textarea id="story-update" value={editor.text} maxLength={30000} rows={7} onChange={(event) => setEditor({ ...editor, text: event.target.value })} required />
      <p className="text-sm text-muted-foreground">This reflects what I remember so far. I can add more later.</p>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!editor.text.trim()} loading={busy}>Confirm and share update</Button><Button type="button" variant="outline" disabled={!editor.text.trim()} onClick={() => void save(false)}>Save private draft</Button><Button type="button" variant="ghost" onClick={() => { if (!editor.text.trim() || window.confirm("Discard these unsaved edits?")) { setEditor(null); setError(""); } }}>Cancel</Button></div></fieldset></form> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {notice ? <p role="status" className="text-sm">{notice}</p> : null}
    {data.history.length ? <details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">Previous versions ({data.history.length})</summary><ol className="mt-4 space-y-5">{data.history.map(item => <li key={item.version}><p className="text-xs text-muted-foreground">Version {item.version} · {item.confirmed ? "Confirmed" : "Private draft"} · {new Date(item.saved_at).toLocaleString()}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{item.text}</p></li>)}</ol></details> : null}
  </section>;
}
