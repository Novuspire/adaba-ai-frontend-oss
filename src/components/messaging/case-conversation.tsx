"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCaseThread, markCaseRead, sendCaseMessage } from "@/features/case-messaging/api";
import type { z } from "zod";
import type { caseThread } from "@/features/case-messaging/schemas";
import type { CaseMessage } from "@/features/case-messaging/schemas";
import { Button } from "@/components/ui/button";
import { NewIndicator, newItemHighlight } from "@/components/ui/new-indicator";
import { CheckIcon, ChecksIcon } from "@phosphor-icons/react";
import { Textarea } from "@/components/ui/textarea";
export function CaseConversation({ caseId, viewerId, initialThread, appearance = "default", advisorInitials = "LA" }: { caseId: string; viewerId: string; initialThread?: z.infer<typeof caseThread>; appearance?: "default" | "survivor"; advisorInitials?: string }) {
  const client = useQueryClient();
  const key = ["case-communication", caseId, viewerId];
  const query = useQuery({ queryKey: key, initialData: initialThread, queryFn: ({ signal }) => fetchCaseThread(caseId, signal), refetchInterval: 10000, retry: false });
  const [draft, setDraft] = useState(""), [error, setError] = useState(""), [sending, setSending] = useState(false);
  const [earlier, setEarlier] = useState<{ conversation: string | null; messages: CaseMessage[] }>({ conversation: null, messages: [] }), [hasEarlier, setHasEarlier] = useState<boolean | null>(null), [loadingEarlier, setLoadingEarlier] = useState(false);
  const retry = useRef<{ content: string; id: string } | null>(null);
  const [draftToken, setDraftToken] = useState<string | null>(null);
  const receipt = useRef("");
  const list = useRef<HTMLOListElement>(null);
  const atBottom = useRef(true);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = list.current; if (!element) return;
    const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting), { threshold: 0.1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [query.isPending, query.isError]);
  const last = query.data?.messages.at(-1)?.id;
  const conversation = query.data?.conversation_id;
  const archiveKey = conversation ? `${conversation}:${query.data?.survivor_label ?? ""}` : null;
  useEffect(() => {
    if (!visible || !last || document.visibilityState !== "visible" || !atBottom.current) return;
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    if (receipt.current === last) return;
    let cancelled = false;
    void markCaseRead(caseId, last).then(() => { if (!cancelled) { receipt.current = last; void client.invalidateQueries({ queryKey: ["case-communication", caseId, viewerId] }); } }).catch(() => {});
    return () => { cancelled = true; };
  }, [caseId, client, last, query.dataUpdatedAt, viewerId, visible]);
  async function send(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim(); if (!content || sending) return;
    if (retry.current?.content !== content) retry.current = { content, id: crypto.randomUUID() };
    setSending(true); setError("");
    try {
      await sendCaseMessage(caseId, { content, request_id: retry.current!.id, assignment_token: draftToken ?? query.data!.assignment_token });
      setDraft(""); setDraftToken(null); retry.current = null; atBottom.current = true;
      await client.invalidateQueries({ queryKey: ["case-communication", caseId, viewerId] });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Message not sent. Please retry."); }
    finally { setSending(false); }
  }
  async function older() {
    const first = (earlier.conversation === archiveKey ? earlier.messages[0]?.id : undefined) ?? query.data?.messages[0]?.id; if (!first) return;
    setLoadingEarlier(true); setError("");
    try { const data = await fetchCaseThread(caseId, undefined, first); const nextArchiveKey = data.conversation_id ? `${data.conversation_id}:${data.survivor_label ?? ""}` : null; setEarlier(current => ({ conversation: nextArchiveKey, messages: [...data.messages, ...(current.conversation === nextArchiveKey ? current.messages : [])] })); setHasEarlier(data.has_more); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Earlier messages could not be loaded."); }
    finally { setLoadingEarlier(false); }
  }
  if (query.isPending) return <p role="status" className="py-4 text-sm text-muted-foreground">Loading messages…</p>;
  if (query.isError) return <div role="alert" className="py-4"><p>{query.error.message}</p><Button variant="soft-outline" onClick={() => void query.refetch()} className="mt-3">Reload messages</Button></div>;
  const messages = [...new Map([...(conversation && earlier.conversation === archiveKey ? earlier.messages : []), ...query.data.messages].map(item => [item.id, item])).values()];
  return <div className="mt-4 min-w-0 space-y-4">
    {appearance !== "survivor" && query.data.survivor_label ? <p className="text-sm text-muted-foreground">Survivor (alias): <span className="break-words font-semibold text-foreground">{query.data.survivor_label}</span></p> : null}
    {(earlier.conversation === archiveKey ? (hasEarlier ?? query.data.has_more) : query.data.has_more) && <Button variant="soft-outline" onClick={() => void older()} disabled={loadingEarlier}>{loadingEarlier ? "Loading…" : "Load earlier messages"}</Button>}
    {query.isFetching ? <p role="status" className="text-xs text-muted-foreground">Updating messages…</p> : null}
    <ol ref={list} onScroll={event => {
      const target = event.currentTarget;
      atBottom.current = target.scrollHeight - target.scrollTop - target.clientHeight < 32;
      if (visible && atBottom.current && last && receipt.current !== last && document.visibilityState === "visible") {
        void markCaseRead(caseId, last).then(() => { receipt.current = last; void client.invalidateQueries({ queryKey: ["case-communication", caseId, viewerId] }); }).catch(() => {});
      }
    }} aria-label="Case messages" className={appearance === "survivor" ? "max-h-[520px] space-y-5 overflow-y-auto py-2" : "max-h-[520px] space-y-4 overflow-y-auto rounded-lg border border-border p-4"}>
      {messages.length ? messages.map(message => <li key={message.id} className={appearance === "survivor" ? `flex max-w-[90%] gap-3 sm:max-w-[82%] ${message.from_me ? "ml-auto flex-row-reverse" : ""}` : `max-w-[90%] rounded-lg p-3 sm:max-w-[80%] ${message.from_me ? "ml-auto bg-brand-blue-surface" : "bg-muted"}`}>
        {appearance === "survivor" ? <span aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-[11px] font-bold ${message.from_me ? "bg-brand-primary text-white" : "bg-brand-blue-surface text-brand-primary"}`}>{message.from_me ? "ME" : advisorInitials}</span> : null}
        <div className={`min-w-0 rounded-lg ${message.is_unread && !message.from_me ? newItemHighlight : ""}`}><p className={appearance === "survivor" ? "sr-only" : "text-xs font-semibold"}>{message.from_me ? "You" : message.sender_label}</p><p className={appearance === "survivor" ? `whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${message.from_me ? "rounded-tr-sm bg-brand-blue-surface" : "rounded-tl-sm bg-muted"}` : "mt-2 whitespace-pre-wrap break-words text-sm leading-6"}>{message.text}</p>{message.is_unread && !message.from_me ? <NewIndicator label="Unread" className="mt-2" /> : null}<time className="mt-2 block text-xs text-muted-foreground" dateTime={message.at}>{new Date(message.at).toLocaleString()}{message.from_me ? <span className="ml-1 inline-flex items-center gap-1">{message.delivery_status === "read" ? <ChecksIcon aria-hidden className="size-3 text-brand-primary"/> : <CheckIcon aria-hidden className="size-3 text-brand-primary"/>}{message.delivery_status === "read" ? "Read" : "Sent"}</span> : null}</time></div></li>) : <li className="text-sm text-muted-foreground">No messages yet.</li>}
    </ol>
    {query.data.reason ? <p className="text-sm text-muted-foreground">{query.data.reason}</p> : null}
    {draft.trim() && draftToken !== query.data.assignment_token ? <p role="alert" className="text-sm text-destructive">The assigned lawyer changed. Reload the case before sending this draft.</p> : null}
    {query.data.can_send ? <form onSubmit={send} className={appearance === "survivor" ? "mt-6 flex flex-col gap-3 sm:flex-row" : "space-y-3"}><label htmlFor={`message-${caseId}`} className={appearance === "survivor" ? "sr-only" : "block text-sm font-medium"}>Message</label><Textarea id={`message-${caseId}`} value={draft} onChange={event => { if (!draft.trim()) setDraftToken(query.data.assignment_token); setDraft(event.target.value); }} maxLength={4000} disabled={sending} placeholder="Write a message…" className={appearance === "survivor" ? "min-h-10 flex-1 resize-y" : "min-h-24"}/><div className="flex justify-end"><Button type="submit" disabled={!draft.trim() || sending || draftToken !== query.data.assignment_token}>{sending ? "Sending…" : "Send message"}</Button></div></form> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
  </div>;
}
