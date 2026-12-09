"use client";
import { useId } from "react";
import { Input } from "@/components/ui/input";
import type { ReferenceDetails } from "@/features/library/schema";
import { JurisdictionFields } from "./jurisdiction-fields";

export function ReferenceDetailsFields({ value, onChange, disabled, batch = false }: {
  value: ReferenceDetails; onChange: (value: ReferenceDetails) => void; disabled?: boolean; batch?: boolean;
}) {
  const id = useId();
  const field = (key: "source_title" | "source_version" | "provision", label: string, placeholder: string) => <div key={key} className={key === "source_title" ? "sm:col-span-2" : ""}>
    <label htmlFor={`${id}-${key}`} className="mb-1.5 block text-sm font-medium">{label}</label>
    <Input id={`${id}-${key}`} value={value[key]} disabled={disabled} onChange={event => onChange({ ...value, [key]: event.target.value })} maxLength={key === "source_title" || key === "provision" ? 200 : 100} placeholder={placeholder} />
  </div>;
  return <fieldset disabled={disabled} className="grid min-w-0 gap-4 sm:grid-cols-2">
    <legend className="sr-only">{batch ? "Shared document details" : "Document details"}</legend>
    {!batch ? field("source_title", "Title", "Document title") : null}
    {!batch ? <JurisdictionFields label="Jurisdiction" value={value.jurisdiction}
      onChange={jurisdiction => onChange({ ...value, jurisdiction })} disabled={disabled} className="sm:col-span-2" /> : null}
    {field("source_version", "Version or edition", "e.g. 2024 amendment")}
    <div><label htmlFor={`${id}-issues`} className="mb-1.5 block text-sm font-medium">Issue types</label><Input id={`${id}-issues`} value={value.issue_types.join(", ")} onChange={event => onChange({ ...value, issue_types: event.target.value.split(",").map(item => item.trim()) })} placeholder="Up to 4, separated by commas" maxLength={326} /></div>
    <div><label htmlFor={`${id}-type`} className="mb-1.5 block text-sm font-medium">Material type</label><select id={`${id}-type`} value={value.source_type} onChange={event => onChange({ ...value, source_type: event.target.value as ReferenceDetails["source_type"] })} className="h-10 w-full rounded-md border bg-card px-3 text-sm"><option value="law">Law</option><option value="judgment">Judgment</option><option value="treaty">Treaty</option><option value="guidance">Guidance</option><option value="template">Drafting template</option><option value="resource">Resource</option></select></div>
    {field("provision", "Section or article (optional)", "For an extract, e.g. Article 7")}
    <label className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" checked={value.fictional} onChange={event => onChange({ ...value, fictional: event.target.checked })} className="size-4 accent-brand-primary" />Fictional test material</label>
  </fieldset>;
}
