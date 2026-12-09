import { cn } from "@/lib/utils";

/** Use “New” for recent items and “Unread” only for an actual read state. */
export function NewIndicator({ label = "New", title, className }: { label?: "New" | "Unread" | "New draft" | "New assignment"; title?: string; className?: string }) {
  return <span title={title} className={cn("inline-flex items-center rounded-full bg-brand-blue-surface px-2 py-0.5 text-xs font-semibold text-brand-primary", className)}>{label}</span>;
}

export const newItemHighlight = "bg-brand-blue-surface/50";

export function isRecentItem(value: string | null | undefined, now = Date.now()) {
  if (!value) return false;
  const age = now - Date.parse(value);
  return Number.isFinite(age) && age >= 0 && age < 7 * 24 * 60 * 60 * 1000;
}
