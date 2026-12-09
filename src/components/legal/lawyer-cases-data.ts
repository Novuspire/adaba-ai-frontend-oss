import type { LegalDetail } from "@/features/legal-workspace/schemas";
import type { TimelineEvent } from "@/components/survivor/cases/timeline/types";

export type LawyerCaseFilter =
  | "all"
  | "high-priority"
  | "needs-review"
  | "awaiting-response"
  | "draft-ready";

export type LawyerCaseRecord = {
  id?: string;
  description?: string;
  detail?: LegalDetail;
  progress?: boolean[];
  timeline?: TimelineEvent[];
  caseNumber: string;
  alias: string;
  initials: string;
  summary: string;
  status: Exclude<LawyerCaseFilter, "all">;
  statusLabel: string;
  priority: "high" | "standard" | "unreviewed";
  lastActivityLabel: string;
  lastActivityHours: number;
  reportedOn: string | null;
  stage: number;
  evidenceCount: number;
  latestMessage: string;
  conduct: string[];
  confidence: number | null;
  pendingActions: string[];
  testimonyState: string;
  messagePreview: string;
  draftName: string;
};

export const mockLawyerCases: LawyerCaseRecord[] = [
  {
    caseNumber: "A-1042",
    alias: "Amara O.",
    initials: "AO",
    summary: "Repeated non-consensual image sharing",
    status: "high-priority",
    statusLabel: "High priority",
    priority: "high",
    lastActivityLabel: "2h ago",
    lastActivityHours: 2,
    reportedOn: "2026-09-08",
    stage: 5,
    evidenceCount: 6,
    latestMessage: "2h ago",
    conduct: [
      "Non-consensual intimate image sharing",
      "Repeated threatening messages",
      "Impersonation / fake-profile behaviour",
      "Online harassment",
    ],
    confidence: 88,
    pendingActions: [
      "Review newly uploaded screenshots",
      "Review supporting evidence context",
      "Open draft affidavit",
    ],
    testimonyState: "Initial testimony submitted",
    messagePreview: "I have added a few more details to the evidence I shared.",
    draftName: "Draft affidavit — Case A-1042",
  },
  {
    caseNumber: "A-1099",
    alias: "Client Protected",
    initials: "CP",
    summary: "Impersonation on social platform",
    status: "awaiting-response",
    statusLabel: "Awaiting response",
    priority: "standard",
    lastActivityLabel: "4h ago",
    lastActivityHours: 4,
    reportedOn: "2026-09-10",
    stage: 3,
    evidenceCount: 4,
    latestMessage: "4h ago",
    conduct: ["Impersonation", "Account misuse", "Online harassment"],
    confidence: 81,
    pendingActions: ["Review survivor response", "Confirm triage", "Check account evidence"],
    testimonyState: "Testimony received; follow-up requested",
    messagePreview: "I can share the original profile link this afternoon.",
    draftName: "Triage notes — Case A-1099",
  },
  {
    caseNumber: "A-1101",
    alias: "Anonymous User",
    initials: "AU",
    summary: "Online harassment and threats",
    status: "needs-review",
    statusLabel: "Needs evidence review",
    priority: "standard",
    lastActivityLabel: "1 day ago",
    lastActivityHours: 24,
    reportedOn: "2026-09-11",
    stage: 3,
    evidenceCount: 3,
    latestMessage: "Yesterday",
    conduct: ["Online harassment", "Threatening messages"],
    confidence: 76,
    pendingActions: ["Review uploaded screenshots", "Check message timeline"],
    testimonyState: "Initial testimony submitted",
    messagePreview: "The messages continued after I blocked the account.",
    draftName: "No draft document yet",
  },
  {
    caseNumber: "A-1087",
    alias: "Kemi O.",
    initials: "KO",
    summary: "Cyberstalking and intimidation",
    status: "draft-ready",
    statusLabel: "Draft ready",
    priority: "standard",
    lastActivityLabel: "1 day ago",
    lastActivityHours: 27,
    reportedOn: "2026-09-07",
    stage: 5,
    evidenceCount: 8,
    latestMessage: "1 day ago",
    conduct: ["Cyberstalking", "Intimidation", "Repeated contact"],
    confidence: 84,
    pendingActions: ["Review affidavit draft", "Confirm supporting evidence"],
    testimonyState: "Testimony and follow-up received",
    messagePreview: "Thank you. I have reviewed the draft notes.",
    draftName: "Draft affidavit — Case A-1087",
  },
  {
    caseNumber: "A-1120",
    alias: "Temi A.",
    initials: "TA",
    summary: "Non-consensual image sharing",
    status: "needs-review",
    statusLabel: "Needs review",
    priority: "standard",
    lastActivityLabel: "3 days ago",
    lastActivityHours: 72,
    reportedOn: "2026-09-05",
    stage: 2,
    evidenceCount: 2,
    latestMessage: "3 days ago",
    conduct: ["Non-consensual image sharing", "Online harassment"],
    confidence: 72,
    pendingActions: ["Review intake summary", "Check initial evidence"],
    testimonyState: "Initial testimony submitted",
    messagePreview: "I have attached the messages that came with the post.",
    draftName: "No draft document yet",
  },
];
