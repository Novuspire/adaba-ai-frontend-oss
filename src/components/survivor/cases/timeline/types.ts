export type TimelineEvent = {
  id: string;
  dateLabel: string;
  timeReference?: string;
  title: string;
  description: string;
  time?: string;
  location?: string;
  status: "complete" | "clarification" | "current";
  source: "generated" | "survivor";
  attachments: string[];
  evidenceLinks?: string[];
  linkedEvidenceCount?: number;
  evidenceIds?: string[];
  advisorNote?: string;
  clarification?: {
    request: string;
    askedAt: string;
  };
};

export type TimelineEventDetails = Pick<
  TimelineEvent,
  | "dateLabel"
  | "title"
  | "description"
  | "time"
  | "location"
  | "attachments"
  | "evidenceLinks"
>;

export type MissingIncidentDraft = {
  approximateDate: string;
  time: string;
  platform: string;
  title: string;
  description: string;
  existingEvidence: string;
  attachments: string[];
};

export const emptyMissingIncidentDraft: MissingIncidentDraft = {
  approximateDate: "",
  time: "",
  platform: "",
  title: "",
  description: "",
  existingEvidence: "",
  attachments: [],
};
