import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";

export function reorderTimeline(
  events: TimelineEvent[],
  from: number,
  to: number,
) {
  if (
    from < 0 ||
    to < 0 ||
    from >= events.length ||
    to >= events.length ||
    from === to
  )
    return events;
  const reordered = [...events];
  const [event] = reordered.splice(from, 1);
  reordered.splice(to, 0, event);
  return reordered;
}
