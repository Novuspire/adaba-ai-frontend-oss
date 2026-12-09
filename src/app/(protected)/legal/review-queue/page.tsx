import type { Metadata } from "next";
import { loadLegalReviewQueue } from "@/features/legal-workspace/server";
import { LawyerReviewQueueSection } from "@/components/legal/lawyer-review-queue-section";
export const metadata: Metadata = { title: "Review Queue | Justice Intake", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  return <LawyerReviewQueueSection {...await loadLegalReviewQueue(await searchParams)} />;
}
