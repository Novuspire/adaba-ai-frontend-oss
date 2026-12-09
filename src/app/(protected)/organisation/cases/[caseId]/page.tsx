import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OrganisationCaseDetail } from "@/components/organisation/organisation-case-detail";
import { caseListHref, parseCaseListQuery } from "@/features/organisation-cases/paths";
import { loadOrganisationCase } from "@/features/organisation-cases/server";
import { ApiError } from "@/lib/api/client";
import { uuidSchema } from "@/lib/api/schemas";

export const metadata: Metadata = {
  title: "Case details | Justice Intake",
  robots: { index: false, follow: false },
};

export default async function OrganisationCasePage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ caseId }, query] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(caseId).success) notFound();
  const backHref = caseListHref(parseCaseListQuery(query).data);

  const { record, options } = await loadOrganisationCase(caseId).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return <OrganisationCaseDetail key={record.id} record={record} options={options} backHref={backHref} />;
}
