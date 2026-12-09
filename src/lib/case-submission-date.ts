const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatCaseSubmission(value: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return { date: "Not recorded", detail: "Not recorded" };
  }
  const label = dateFormat.format(date);
  return { date: label, detail: value?.includes("T") ? `${label}, ${timeFormat.format(date)} UTC` : label };
}
