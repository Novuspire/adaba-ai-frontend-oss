import { redirect } from "next/navigation";
import { legalCaseHref } from "@/features/legal-workspace/navigation";
import { uuidSchema } from "@/lib/api/schemas";
export default async function LawyerDocumentsPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const caseId = uuidSchema.safeParse((await searchParams).case);
  redirect(caseId.success ? legalCaseHref(caseId.data, "documents") : "/legal/cases");
}
