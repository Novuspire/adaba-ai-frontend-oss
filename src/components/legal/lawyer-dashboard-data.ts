export type LawyerDashboardMetric = {
  id: string;
  label: string;
  value: number | null;
  detail: string;
  icon: "folder" | "priority" | "document" | "message";
  tone: "neutral" | "urgent";
};

export type LawyerAttentionCase = {
  id: string;
  caseId?: string;
  summary: string;
  issue?: string | null;
  status: string;
  statusTone: "urgent" | "ready" | "review" | "message";
  lastActivity: string;
  action: string;
};

export type LawyerFocusTask = {
  id: string;
  label: string;
  count: number;
  icon: "document" | "pencil" | "message" | "check";
};

export type LawyerRecentActivity = {
  caseId?: string;
  id: string;
  description: string;
  occurredAt: string;
  icon: "upload" | "message" | "check" | "document";
  tone: "purple" | "blue" | "green";
};

export type LawyerDashboardData = {
  attentionTotal?: number;
  generatedAt?: string;
  metrics: LawyerDashboardMetric[];
  attentionCases: LawyerAttentionCase[];
  focusTasks: LawyerFocusTask[];
  recentActivity: LawyerRecentActivity[];
};

export const mockLawyerDashboardData: LawyerDashboardData = {
  metrics: [
    {
      id: "active-cases",
      label: "Active Cases",
      value: 6,
      detail: "Currently in your care",
      icon: "folder",
      tone: "neutral",
    },
    {
      id: "high-priority",
      label: "High Priority",
      value: 2,
      detail: "Require your attention",
      icon: "priority",
      tone: "urgent",
    },
    {
      id: "pending-review",
      label: "Pending Review",
      value: 4,
      detail: "Evidence or drafts",
      icon: "document",
      tone: "neutral",
    },
    {
      id: "unread-messages",
      label: "Unread Messages",
      value: 5,
      detail: "From survivors",
      icon: "message",
      tone: "neutral",
    },
  ],
  attentionCases: [
    {
      id: "A-1042",
      summary: "Repeated non-consensual image sharing",
      status: "High priority",
      statusTone: "urgent",
      lastActivity: "2h ago",
      action: "Review now",
    },
    {
      id: "A-1099",
      summary: "Impersonation on social platform",
      status: "Ready for confirmation",
      statusTone: "ready",
      lastActivity: "4h ago",
      action: "Confirm triage",
    },
    {
      id: "A-1101",
      summary: "Online harassment and threats",
      status: "Evidence awaiting review",
      statusTone: "review",
      lastActivity: "1 day ago",
      action: "Review evidence",
    },
    {
      id: "A-1087",
      summary: "Cyberstalking and intimidation",
      status: "New survivor message",
      statusTone: "message",
      lastActivity: "1 day ago",
      action: "Read message",
    },
  ],
  focusTasks: [
    { id: "evidence", label: "Review evidence", count: 4, icon: "document" },
    { id: "affidavits", label: "Review draft affidavits", count: 3, icon: "pencil" },
    { id: "messages", label: "Respond to survivor messages", count: 5, icon: "message" },
    { id: "triage", label: "Confirm triage", count: 2, icon: "check" },
  ],
  recentActivity: [
    {
      id: "evidence-uploaded",
      description: "Evidence uploaded for Case #A-1101",
      occurredAt: "2026-10-12T10:24:00+01:00",
      icon: "upload",
      tone: "purple",
    },
    {
      id: "survivor-replied",
      description: "Survivor replied to your message (Case #A-1087)",
      occurredAt: "2026-10-12T09:17:00+01:00",
      icon: "message",
      tone: "blue",
    },
    {
      id: "triage-completed",
      description: "Triage completed for Case #A-1099",
      occurredAt: "2026-10-11T16:32:00+01:00",
      icon: "check",
      tone: "green",
    },
    {
      id: "draft-updated",
      description: "Draft affidavit updated (Case #A-1042)",
      occurredAt: "2026-10-11T11:08:00+01:00",
      icon: "document",
      tone: "blue",
    },
  ],
};
