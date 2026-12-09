"use client";
import { createContext, useContext } from "react";
export type LiveTimelineControls = {
  canEdit: boolean;
  beginEdit?: () => void;
  cancelEdit?: () => void;
  existingEvidence: { id: string; label: string; link?: string | null }[];
  upload: (files: File[]) => Promise<string[]>;
  addLink: (link: string) => Promise<void>;
  saveDraft: () => Promise<void>;
  sendResponse: (eventId: string, text: string) => Promise<void>;
};
export const LiveTimelineContext = createContext<LiveTimelineControls | null>(null);
export const useLiveTimeline = () => useContext(LiveTimelineContext);
