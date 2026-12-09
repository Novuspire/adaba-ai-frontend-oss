// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { CaseTimelineTab } from "@/components/survivor/cases/timeline/case-timeline-tab";
import { getMockTimeline } from "@/components/survivor/cases/timeline/mock-timeline";
import { reorderTimeline } from "@/components/survivor/cases/timeline/reorder-timeline";
import { emptyMissingIncidentDraft } from "@/components/survivor/cases/timeline/types";
import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";

afterEach(cleanup);

function TimelineHarness() {
  const [events, setEvents] = useState(getMockTimeline("A-1042"));
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>(
    {},
  );
  const [missingIncidentDraft, setMissingIncidentDraft] = useState(
    emptyMissingIncidentDraft,
  );
  return (
    <CaseTimelineTab
      caseNumber="A-1042"
      advisor={{ name: "Chidinma O.", initials: "CO" }}
      events={events}
      onEventsChange={setEvents}
      responseDrafts={responseDrafts}
      onResponseDraftsChange={setResponseDrafts}
      missingIncidentDraft={missingIncidentDraft}
      onMissingIncidentDraftChange={setMissingIncidentDraft}
    />
  );
}

it("shows the advisor's request only after Respond, then restores timeline help", async () => {
  const user = userEvent.setup();
  render(
    <CaseTimelineTab
      caseNumber="A-1042"
      advisor={{ name: "Chidinma O.", initials: "CO" }}
      events={getMockTimeline("A-1042")}
      onEventsChange={vi.fn()}
      responseDrafts={{}}
      onResponseDraftsChange={vi.fn()}
      missingIncidentDraft={emptyMissingIncidentDraft}
      onMissingIncidentDraftChange={vi.fn()}
    />,
  );

  expect(screen.getByText("How this timeline helps")).toBeInTheDocument();
  expect(
    screen.queryByText("Respond to clarification request"),
  ).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Respond" }));
  expect(
    screen.getByText("Respond to clarification request"),
  ).toBeInTheDocument();
  expect(screen.getByText(/January message screenshots/)).toBeInTheDocument();
  expect(screen.queryByText("How this timeline helps")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Close event details" }));
  expect(screen.getByText("How this timeline helps")).toBeInTheDocument();
  expect(
    screen.queryByText("Respond to clarification request"),
  ).not.toBeInTheDocument();
});

it("opens the correction modal from Correct event", async () => {
  const user = userEvent.setup();
  render(<TimelineHarness />);

  await user.click(screen.getAllByRole("button", { name: "Correct event" })[0]);
  const dialog = screen.getByRole("dialog", { name: "Correct timeline event" });
  expect(dialog).toBeInTheDocument();
  expect(dialog.querySelectorAll("form")).toHaveLength(1);
  expect(screen.getByDisplayValue("First incident")).toBeInTheDocument();
  expect(screen.getByText(/Add supporting evidence/)).toBeInTheDocument();
  await user.type(
    screen.getByRole("textbox", { name: "Supporting evidence link" }),
    "https://example.com/evidence{Enter}",
  );
  expect(dialog).toBeInTheDocument();
  expect(screen.getByText("https://example.com/evidence")).toBeInTheDocument();
  await user.clear(screen.getByDisplayValue("First incident"));
  await user.type(
    screen.getByRole("textbox", { name: /Event title/ }),
    "Corrected first incident",
  );
  await user.click(screen.getByRole("button", { name: "Save correction" }));
  expect(
    screen.getByRole("heading", { name: "Corrected first incident" }),
  ).toBeInTheDocument();
});

it("opens a small calendar from the timeline date and updates that event", async () => {
  const user = userEvent.setup();
  render(<TimelineHarness />);

  expect(
    screen.getByRole("heading", { name: "First incident" }).closest("li"),
  ).toHaveClass("cursor-grab");
  await user.click(
    screen.getByRole("button", { name: "Edit date for First incident" }),
  );
  expect(screen.queryByRole("dialog", { name: "Correct timeline event" })).not.toBeInTheDocument();
  expect(screen.getByText("Choose a day to update this event's date.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /December 16/ }));
  expect(screen.getByRole("button", { name: "Edit date for First incident" })).toHaveTextContent("16 Dec 2025");
  expect(screen.getByRole("button", { name: "Edit date for Reported to HR" })).toHaveTextContent("17 Feb 2026");
  await waitFor(() =>
    expect(screen.queryByText("Choose a day to update this event's date.")).not.toBeInTheDocument(),
  );
});

it("opens the missing incident form on the right and adds a preview event", async () => {
  const user = userEvent.setup();
  render(<TimelineHarness />);

  await user.click(
    screen.getByRole("button", { name: "Add missing incident" }),
  );
  expect(screen.getByText(/approximate dates are fine/)).toBeInTheDocument();
  await user.type(
    screen.getByPlaceholderText("e.g. 14 Feb 2026"),
    "Around Mar 2026",
  );
  await user.type(
    screen.getByPlaceholderText("e.g. Received threatening messages"),
    "Follow-up incident",
  );
  await user.type(
    screen.getByPlaceholderText("Tell us what happened..."),
    "A further message arrived.",
  );
  await user.click(screen.getByRole("button", { name: "Add to timeline" }));

  expect(
    screen.getByRole("heading", { name: "Follow-up incident" }),
  ).toBeInTheDocument();
  expect(screen.getByText("How this timeline helps")).toBeInTheDocument();
});

it("moves events without mutating the original list", () => {
  const events: TimelineEvent[] = getMockTimeline("A-1042");
  const moved = reorderTimeline(events, 2, 0);
  expect(moved[0].id).toBe("ongoing-harassment");
  expect(events[0].id).toBe("first-incident");
});

it("reorders an event through the accessible move controls", async () => {
  const user = userEvent.setup();
  render(<TimelineHarness />);

  await user.click(
    screen.getByRole("button", { name: "More options for First incident" }),
  );
  await user.click(screen.getByRole("button", { name: "Move down" }));

  const headings = screen.getAllByRole("heading", { level: 3 });
  expect(headings[0]).toHaveTextContent("Reported to HR");
  expect(headings[1]).toHaveTextContent("First incident");
});
