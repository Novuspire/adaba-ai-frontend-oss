"use client";

import { useLiveTimeline } from "./live-timeline-context";
import { LinkSimpleIcon, PaperclipIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { Input } from "@/components/ui/input";

type TimelineEvidencePickerProps = {
  attachments: string[];
  links: string[];
  onAttachmentsChange: (items: string[]) => void;
  onLinksChange: (items: string[]) => void;
};

export function TimelineEvidencePicker({
  attachments,
  links,
  onAttachmentsChange,
  onLinksChange,
}: TimelineEvidencePickerProps) {
  const live = useLiveTimeline();
  const [busy, setBusy] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");
  const [linkError, setLinkError] = useState("");

  async function addLink() {
    try {
      const url = new URL(linkDraft.trim());
      if (url.protocol !== "http:" && url.protocol !== "https:")
        throw new Error();
      if (live) await live.addLink(url.toString());
      onLinksChange([...links, url.toString()]);
      setLinkDraft("");
      setLinkError("");
    } catch {
      setLinkError("Enter a complete http or https link.");
    }
  }

  return (
    <div className="space-y-3">
      <p className="font-heading text-sm font-semibold">
        Add supporting evidence (optional)
      </p>
      {busy ? <p role="status" className="text-sm">Uploading evidence…</p> : null}
      <FileDropzone
        accept="image/*,video/*,audio/*,.pdf"
        hint="Images · Videos · PDFs · Audio · Screenshots"
        onFilesSelected={(files) => {
          if (live) {
            setBusy(true);
            void live.upload(files).then(items => onAttachmentsChange([...attachments, ...items])).catch(error => setLinkError(error instanceof Error ? error.message : "Upload failed.")).finally(() => setBusy(false));
          } else onAttachmentsChange([...attachments, ...files.map(file => file.name)]);
        }}
      />
      <div className="flex gap-2">
        <Input
          type="url"
          value={linkDraft}
          onChange={(event) => {
            setLinkDraft(event.target.value);
            setLinkError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (linkDraft.trim()) addLink();
            }
          }}
          placeholder="Paste a URL or social media link"
          aria-label="Supporting evidence link"
          aria-invalid={Boolean(linkError)}
          className="h-10"
        />
        <Button
          type="button"
          variant="soft-outline"
          disabled={!linkDraft.trim()}
          onClick={addLink}
        >
          Add link
        </Button>
      </div>
      {linkError ? (
        <p role="alert" className="text-xs text-destructive">
          {linkError}
        </p>
      ) : null}
      {attachments.length || links.length ? (
        <ul className="space-y-1.5">
          {attachments.map((name, index) => (
            <li
              key={`file-${index}`}
              className="flex items-center gap-2 rounded-md border px-2 py-1 text-xs"
            >
              <PaperclipIcon aria-hidden="true" className="size-3 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${name}`}
                onClick={() =>
                  onAttachmentsChange(
                    attachments.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
          {links.map((url, index) => (
            <li
              key={`link-${index}`}
              className="flex items-center gap-2 rounded-md border px-2 py-1 text-xs"
            >
              <LinkSimpleIcon aria-hidden="true" className="size-3 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{url}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${url}`}
                onClick={() =>
                  onLinksChange(
                    links.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-[11px] leading-4 text-muted-foreground">
        {live ? "Files and links are saved as case evidence. Save or confirm your timeline to keep their links to this event." : "Files and links are selected for this preview only. They are not uploaded or shared."}
      </p>
    </div>
  );
}
