"use client";

import { CloudArrowUpIcon } from "@phosphor-icons/react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FileDropzoneProps = {
  onFilesSelected: (files: File[]) => void;
  accept: string;
  hint: string;
  maxFileSize?: number;
  className?: string;
};

export function FileDropzone({
  onFilesSelected,
  accept,
  hint,
  maxFileSize,
  className,
}: FileDropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  function addFiles(files: File[]) {
    if (!files.length) return;
    const acceptedTypes = accept
      .split(",")
      .map((item) => item.trim().toLowerCase());
    const matchingTypes = files.filter((file) =>
      acceptedTypes.some((type) =>
        type.startsWith(".")
          ? file.name.toLowerCase().endsWith(type)
          : type.endsWith("/*")
            ? file.type.startsWith(type.slice(0, -1))
            : file.type === type,
      ),
    );
    const accepted = maxFileSize
      ? matchingTypes.filter((file) => file.size <= maxFileSize)
      : matchingTypes;
    setError(
      matchingTypes.length !== files.length
        ? "Some files are not an accepted type."
        : accepted.length !== matchingTypes.length
          ? "Some files exceed the size limit shown below."
          : "",
    );
    if (accepted.length) onFilesSelected(accepted);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <div>
      <div
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "flex min-h-28 flex-col items-center justify-center rounded-lg border border-dashed px-3 py-4 text-center",
          dragging
            ? "border-brand-primary bg-brand-blue-surface"
            : "border-border bg-muted/20",
          className,
        )}
      >
        <CloudArrowUpIcon
          aria-hidden="true"
          className="size-6 text-brand-primary"
        />
        <p className="mt-1 font-heading text-xs font-semibold">
          Drag &amp; drop files here
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>
        <input
          ref={input}
          type="file"
          multiple
          accept={accept}
          onChange={onInputChange}
          className="sr-only"
          aria-label="Choose files"
        />
        <Button
          type="button"
          variant="soft-outline"
          size="xs"
          className="mt-2"
          onClick={() => input.current?.click()}
        >
          Browse files
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
