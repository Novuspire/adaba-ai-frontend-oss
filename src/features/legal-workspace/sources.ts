import type { LegalDetail } from "./schemas";

function sourceDisplay(source: { source_id: string; source_version: string }, assessmentId: string, index: number) {
  const title = source.source_id.replace(/\s+\(cfa:\/\/[^)]+\)$/, "").trim();
  return {
    anchor: `passage-${assessmentId}-${index + 1}`,
    title: title.startsWith("s3://") ? title.split("/").pop() || "Legal source" : title,
    version: source.source_version.replace(/:[0-9a-f]{64}$/i, "").trim(),
  };
}

export function getCaseLegalSources(detail: LegalDetail) {
  const { status, assessment } = detail.assessment;
  if (status !== "complete" || !assessment) return [];

  const reviewed = detail.reviews.case_summary?.reviewed_violations;
  const { possible_violations: suggested, retrieved_sources: sources } = assessment.result;

  return sources.flatMap((source, index) => {
    if (!source.text.trim()) return [];
    const citations = reviewed != null ? [] : suggested.flatMap(({ category, legal_references }) =>
      (legal_references ?? []).flatMap((reference) => {
        const passage = reference.passage?.trim() ? reference.passage : source.text;
        return reference.source_id === source.source_id && reference.source_version === source.source_version && source.text.includes(passage)
          ? [{ category, passage }] : [];
      }));
    const usedBy = reviewed != null
      ? reviewed.filter((violation) => violation.source_ids.includes(source.source_id))
      : citations;
    if (!usedBy.length) return [];

    return [{
      ...sourceDisplay(source, assessment.id, index),
      passages: reviewed != null ? [source.text] : [...new Set(citations.map((citation) => citation.passage))],
      classifications: [...new Set(usedBy.map((violation) => violation.category))],
    }];
  });
}

export function getCaseResearchSources(detail: LegalDetail, cited = getCaseLegalSources(detail)) {
  const { status, assessment } = detail.assessment;
  if (status !== "complete" || !assessment) return [];
  const used = new Set(cited.map((source) => source.anchor));
  return assessment.result.retrieved_sources.flatMap((source, index) => {
    const display = sourceDisplay(source, assessment.id, index);
    if (used.has(display.anchor) || !source.text.trim()) return [];
    return [{ ...display, passage: source.text }];
  });
}
