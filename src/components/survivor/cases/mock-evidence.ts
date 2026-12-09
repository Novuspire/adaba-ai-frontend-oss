import type { EvidencePreviewItem } from "@/components/survivor/cases/case-evidence-preview-dialog";

export type EvidenceCategory =
  | "all"
  | "screenshots"
  | "documents"
  | "links"
  | "audio";
export type EvidenceItem = EvidencePreviewItem & {
  category: Exclude<EvidenceCategory, "all">;
};

// Presentation-only evidence shared by the case evidence tab and timeline forms.
export const caseEvidence: EvidenceItem[] = [
  {
    id: "evidence-1",
    name: "screenshot_msg_0219.png",
    category: "screenshots",
    added: "19 Feb 2026 · 4:28 PM",
    status: "accepted",
    evidenceId: "EV-7F3A-8C21-0217",
    source: "Messages (screenshot)",
    caseNumber: "A-1042",
  },
  {
    id: "evidence-2",
    name: "threatening_messages.pdf",
    category: "documents",
    added: "18 Feb 2026 · 4:15 AM",
    status: "under_review",
    evidenceId: "EV-7F3A-8C21-0218",
    source: "Uploaded document",
    caseNumber: "A-1042",
  },
  {
    id: "evidence-3",
    name: "instagram_profile_capture.png",
    category: "screenshots",
    added: "17 Feb 2026 · 9:32 PM",
    status: "needs_context",
    evidenceId: "EV-7F3A-8C21-0219",
    source: "Instagram (screenshot)",
    caseNumber: "A-1042",
    contextRequest: {
      requestedBy: "Requested by legal advisor",
      requestedOn: "20 Feb 2026",
      message:
        "Please confirm whether this account belongs to the same person mentioned in your testimony and when this screenshot was taken.",
    },
  },
  {
    id: "evidence-4",
    name: "social-media-post-link",
    category: "links",
    added: "19 Feb 2026 · 4:28 PM",
    status: "accepted",
    evidenceId: "EV-7F3A-8C21-0220",
    source: "Social media link",
    caseNumber: "A-1042",
  },
  {
    id: "evidence-5",
    name: "voice-note-0219.m4a",
    category: "audio",
    added: "19 Feb 2026 · 4:28 PM",
    status: "under_review",
    evidenceId: "EV-7F3A-8C21-0221",
    source: "Voice note",
    caseNumber: "A-1042",
  },
];

export function getMockExistingEvidence(caseNumber: string) {
  return caseEvidence
    .filter((item) => item.caseNumber === caseNumber)
    .map(({ id, name }) => ({ id, label: name }));
}
