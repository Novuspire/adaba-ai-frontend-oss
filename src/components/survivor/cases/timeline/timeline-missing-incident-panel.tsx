"use client";

import {
  InfoIcon,
  PaperclipIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useState, type Dispatch, type SetStateAction } from "react";

import { useLiveTimeline } from "./live-timeline-context";
import { getMockExistingEvidence } from "@/components/survivor/cases/mock-evidence";
import type { MissingIncidentDraft } from "@/components/survivor/cases/timeline/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type TimelineMissingIncidentPanelProps = {
  caseNumber: string;
  draft: MissingIncidentDraft;
  onDraftChange: Dispatch<SetStateAction<MissingIncidentDraft>>;
  onClose: () => void;
  onAdd: () => void;
};

export function TimelineMissingIncidentPanel({
  caseNumber,
  draft,
  onDraftChange,
  onClose,
  onAdd,
}: TimelineMissingIncidentPanelProps) {
  const live = useLiveTimeline();
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const ready = Boolean(
    draft.approximateDate.trim() &&
      draft.title.trim() &&
      draft.description.trim(),
  );
  const hasDraft = Boolean(
    draft.approximateDate.trim() ||
      draft.time ||
      draft.platform ||
      draft.title.trim() ||
      draft.description.trim() ||
      draft.existingEvidence ||
      draft.attachments.length,
  );

  function update<K extends keyof MissingIncidentDraft>(
    key: K,
    value: MissingIncidentDraft[K],
  ) {
    onDraftChange((current) => ({ ...current, [key]: value }));
    setNotice("");
  }

  return (
    <Card
      className="h-fit gap-0 rounded-xl px-5 py-6 shadow-none ring-border sm:px-6"
      aria-label="Add missing incident"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base font-bold">
            Add missing incident
          </h2>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Include any event that&apos;s missing from your timeline. If
            you&apos;re not sure about exact details, that&apos;s okay —
            approximate dates are fine.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close add missing incident"
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-5 space-y-4">
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          Approximate date
          <Input
            value={draft.approximateDate}
            onChange={(event) => update("approximateDate", event.target.value)}
            placeholder="e.g. 14 Feb 2026"
            maxLength={80}
          />
        </label>
        <p className="-mt-2 text-[11px] leading-4 text-muted-foreground">
          If you don&apos;t know the exact date, enter your best estimate (e.g.
          &quot;Feb 2026&quot; or &quot;Around Mar 2026&quot;).
        </p>
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          Time (optional)
          <Input
            type="time"
            value={draft.time}
            onChange={(event) => update("time", event.target.value)}
          />
        </label>
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          Platform / Channel
          <select
            value={draft.platform}
            onChange={(event) => update("platform", event.target.value)}
            className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm font-normal text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            <option value="">Select a platform or channel</option>
            <option>Workplace</option>
            <option>In person</option>
            <option>Slack</option>
            <option>WhatsApp</option>
            <option>Social media</option>
            <option>Phone</option>
            <option>Other</option>
          </select>
        </label>
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          Short event title
          <Input
            value={draft.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="e.g. Received threatening messages"
            maxLength={100}
          />
          <span className="block text-[11px] font-normal text-muted-foreground">
            A short, clear title to help you remember this event.
          </span>
        </label>
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          What happened?
          <Textarea
            value={draft.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Tell us what happened..."
            maxLength={1000}
            className="min-h-24 resize-y"
          />
          <span className="block text-[11px] font-normal text-muted-foreground">
            Include as much detail as you feel comfortable sharing.
          </span>
        </label>
        <label className="block space-y-1.5 font-heading text-xs font-semibold">
          Link to existing evidence (optional)
          <select
            value={draft.existingEvidence}
            onChange={(event) => update("existingEvidence", event.target.value)}
            className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm font-normal text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            <option value="">Select evidence from your case</option>
            {(live?.existingEvidence ?? getMockExistingEvidence(caseNumber)).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <span className="block text-[11px] font-normal text-muted-foreground">
            You can link to a file you&apos;ve already added, or add a new one
            below.
          </span>
        </label>
        <div>
          <p className="mb-2 font-heading text-xs font-semibold">
            Or attach new evidence (optional)
          </p>
          <FileDropzone
            accept=".pdf,.jpg,.jpeg,.png"
            hint="PDF, JPG, PNG (max 10MB each)"
            maxFileSize={10 * 1024 * 1024}
            onFilesSelected={(files) => {
              if (live) { setUploading(true); void live.upload(files).then(items => update("attachments", [...draft.attachments, ...items])).catch(error => setNotice(error instanceof Error ? error.message : "Upload failed.")).finally(() => setUploading(false)); }
              else update("attachments", [...draft.attachments, ...files.map(file => file.name)]);
            }}
          />
          {draft.attachments.length ? (
            <ul className="mt-2 space-y-1">
              {draft.attachments.map((name, index) => (
                <li
                  key={`${name}-${index}`}
                  className="flex items-center gap-2 rounded border px-2 py-1 text-xs"
                >
                  <PaperclipIcon aria-hidden="true" className="size-3" />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      update(
                        "attachments",
                        draft.attachments.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      )
                    }
                  >
                    <XIcon aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <div className="mt-5 flex items-start gap-2 rounded-lg border border-brand-primary/10 bg-brand-blue-surface/80 px-3 py-3">
        <InfoIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-brand-primary"
        />
        <p className="text-xs leading-5 text-muted-foreground">
          {live ? "New files are saved as case evidence. Save your timeline to keep the event links." : "This incident will be added to your timeline preview. Files are not uploaded or shared yet."}
        </p>
      </div>
      {notice ? (
        <p role="status" className="mt-3 text-xs text-brand-primary">
          {notice}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="soft-outline"
          onClick={() =>
            live ? void live.saveDraft().then(() => setNotice("Private draft saved.")).catch(error => setNotice(error.message)) : setNotice("Draft kept in this preview. It has not been saved to your case.")
          }
          disabled={!hasDraft}
        >
          Save draft
        </Button>
        <Button type="button" onClick={onAdd} disabled={!ready || uploading}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add to timeline
        </Button>
      </div>
    </Card>
  );
}
