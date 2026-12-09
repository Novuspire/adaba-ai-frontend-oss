import type { LawyerCaseRecord } from "@/components/legal/lawyer-cases-data";
import { getMockTimeline } from "@/components/survivor/cases/timeline/mock-timeline";
import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";

const sampleTimelines: Record<string, TimelineEvent[]> = {
  "A-1099": [
    {
      id: "impersonation-reported",
      dateLabel: "10 Sep 2026",
      title: "Impersonation reported",
      description: "The survivor reported an impersonation on a social platform.",
      status: "complete",
      source: "generated",
      attachments: [],
    },
    {
      id: "profile-link-requested",
      dateLabel: "11 Sep 2026",
      title: "Profile details requested",
      description: "The legal advisor requested the original profile link for review.",
      status: "clarification",
      source: "generated",
      attachments: [],
      advisorNote: "Please share the original profile link, if it is safe and available.",
      clarification: {
        request: "Could you share the original profile link or a screenshot showing the account name?",
        askedAt: "11 Sep 2026 · 2:18 PM",
      },
    },
  ],
  "A-1101": [
    {
      id: "harassment-reported",
      dateLabel: "11 Sep 2026",
      title: "Online harassment reported",
      description: "The survivor described repeated harassment and threats online.",
      status: "complete",
      source: "generated",
      attachments: [],
    },
    {
      id: "screenshots-added",
      dateLabel: "12 Sep 2026",
      title: "Message screenshots added",
      description: "Screenshots were added to the case after the account was blocked.",
      status: "current",
      source: "survivor",
      attachments: ["Message screenshots"],
      linkedEvidenceCount: 2,
    },
  ],
  "A-1087": [
    {
      id: "repeated-contact-reported",
      dateLabel: "07 Sep 2026",
      title: "Repeated contact reported",
      description: "The survivor reported cyberstalking and intimidation.",
      status: "complete",
      source: "generated",
      attachments: [],
    },
    {
      id: "contact-details-requested",
      dateLabel: "08 Sep 2026",
      title: "Additional context requested",
      description: "The legal advisor asked for context about the repeated contact.",
      status: "clarification",
      source: "generated",
      attachments: [],
      advisorNote: "A little more context can help clarify the sequence of events.",
      clarification: {
        request: "When did the repeated contact begin, and did it continue after you asked for it to stop?",
        askedAt: "08 Sep 2026 · 11:05 AM",
      },
    },
  ],
  "A-1120": [
    {
      id: "image-sharing-reported",
      dateLabel: "05 Sep 2026",
      title: "Image sharing reported",
      description: "The survivor reported non-consensual sharing of an image.",
      status: "complete",
      source: "generated",
      attachments: [],
    },
    {
      id: "messages-added",
      dateLabel: "06 Sep 2026",
      title: "Supporting messages added",
      description: "Messages related to the post were attached to the case.",
      status: "current",
      source: "survivor",
      attachments: ["Supporting messages"],
      linkedEvidenceCount: 2,
    },
  ],
};

export function getLawyerCaseTimeline(caseItem: LawyerCaseRecord): TimelineEvent[] {
  return caseItem.caseNumber === "A-1042"
    ? getMockTimeline(caseItem.caseNumber)
    : sampleTimelines[caseItem.caseNumber] ?? [];
}
