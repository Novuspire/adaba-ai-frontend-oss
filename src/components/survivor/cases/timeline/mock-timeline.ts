import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";

// Presentation data for the case shown in the design. No timeline API is connected yet.
const sampleTimeline: TimelineEvent[] = [
  {
    id: "first-incident",
    dateLabel: "12 Dec 2025",
    title: "First incident",
    description: "You experienced inappropriate behaviour at work.",
    status: "complete",
    source: "generated",
    attachments: ["Affidavit_Copy.pdf"],
    linkedEvidenceCount: 2,
  },
  {
    id: "reported-to-hr",
    dateLabel: "17 Feb 2026",
    title: "Reported to HR",
    description: "You reported what happened to your HR department.",
    status: "complete",
    source: "survivor",
    attachments: ["Evidence_Index.pdf"],
    linkedEvidenceCount: 1,
  },
  {
    id: "ongoing-harassment",
    dateLabel: "Around Feb 2026",
    title: "Ongoing harassment",
    description:
      "You experienced repeated messages and continued unwanted contact over several weeks, including messages on Slack and in person at the office. This made you feel uncomfortable and affected your work.",
    location: "Workplace (office and Slack)",
    status: "clarification",
    source: "generated",
    attachments: [],
    advisorNote:
      "Your legal advisor asked for more detail about when this happened.",
    clarification: {
      request:
        "Please confirm whether this incident happened before or after the January message screenshots.",
      askedAt: "16 Feb 2026 · 3:12 PM",
    },
  },
  {
    id: "formal-complaint",
    dateLabel: "19 Apr 2026",
    title: "Filed a formal complaint",
    description: "You submitted a formal complaint with supporting evidence.",
    status: "complete",
    source: "generated",
    attachments: ["Filing_Acknowledgement.pdf"],
  },
  {
    id: "hearing-notice",
    dateLabel: "22 May 2026",
    title: "Notice of hearing received",
    description: "You received a notice for an upcoming hearing.",
    status: "current",
    source: "generated",
    attachments: ["Hearing_Notice.pdf"],
  },
];

export function getMockTimeline(caseNumber: string): TimelineEvent[] {
  return caseNumber === "A-1042" ? sampleTimeline : [];
}
