"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { countries } from "@/features/library/countries";
import { cn } from "@/lib/utils";

const countryNames = new Set(countries);
const regionalAndInternational = [
  "Africa", "Asia", "Caribbean", "Central America", "Europe", "European Union",
  "International", "North America", "Oceania", "South America",
];
const separator = " · ";
const other = "__other__";

export function JurisdictionFields({
  label, value, onChange, disabled, emptyLabel = "Select a jurisdiction", className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  emptyLabel?: string;
  className?: string;
}) {
  const id = useId();
  const [enteringOther, setEnteringOther] = useState(false);
  const separatorIndex = value.indexOf(separator);
  const prefix = separatorIndex < 0 ? value : value.slice(0, separatorIndex);
  const country = !enteringOther && countryNames.has(prefix) ? prefix : "";
  const region = country && separatorIndex >= 0 ? value.slice(separatorIndex + separator.length) : "";
  const widerScope = !enteringOther && regionalAndInternational.includes(value) ? value : "";
  const selection = country || widerScope || (value || enteringOther ? other : "");

  return (
    <div className={cn("grid min-w-0 gap-3 sm:grid-cols-2", className)}>
      <div className="min-w-0">
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
        <div className="relative">
          <select id={id} value={selection} disabled={disabled}
            className="h-11 w-full appearance-none rounded-lg border border-input bg-card py-2 pe-9 ps-3.5 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:bg-muted disabled:opacity-60 md:text-sm"
            onChange={event => {
              const selected = event.target.value;
              setEnteringOther(selected === other);
              onChange(selected === other ? "" : selected);
            }}>
            <option value="">{emptyLabel}</option>
            <optgroup label="Regional and international">
              {regionalAndInternational.map(name => <option key={name} value={name}>{name}</option>)}
            </optgroup>
            <optgroup label="Countries and territories">
              {countries.map(name => <option key={name} value={name}>{name}</option>)}
            </optgroup>
            <option value={other}>Other</option>
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>
      {selection === other ? (
        <div className="min-w-0">
          <label htmlFor={`${id}-other`} className="mb-1.5 block text-sm font-medium">Jurisdiction name</label>
          <Input id={`${id}-other`} value={value} disabled={disabled} maxLength={100} required
            onChange={event => onChange(event.target.value.trimStart())} />
        </div>
      ) : country ? (
        <div className="min-w-0">
          <label htmlFor={`${id}-region`} className="mb-1.5 block text-sm font-medium">State, province or district (optional)</label>
          <Input id={`${id}-region`} value={region} disabled={disabled} maxLength={100 - country.length - separator.length}
            onChange={event => {
              const localArea = event.target.value.trimStart();
              onChange(localArea ? `${country}${separator}${localArea}` : country);
            }} />
        </div>
      ) : null}
    </div>
  );
}
