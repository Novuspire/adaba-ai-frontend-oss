"use client";

import { useId } from "react";
import { intakeAnswerSchema, type SurvivorIntake } from "@/features/intake/schema";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const selectStyle = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring";
export function SurvivorIntakeFields({ value, onChange }: {
  value: SurvivorIntake; onChange: (value: SurvivorIntake) => void;
}) {
  const id = useId();
  function answer(key: "safe_to_contact" | "immediate_concern" | "support_requested", label: string) {
    return <div className="space-y-2"><label htmlFor={`${id}-${key}`} className="block text-sm font-semibold">{label}</label>
      <select id={`${id}-${key}`} className={selectStyle} value={value[key]} onChange={event => onChange({ ...value, [key]: intakeAnswerSchema.parse(event.target.value) })}>
        <option value="not_asked">Not answered</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">Not sure</option><option value="declined">Prefer not to say</option>
      </select></div>;
  }
  function text(key: "contact_window" | "safety_details" | "confidentiality" | "harm_location" | "impact" | "desired_outcome" | "support_details", label: string, max: number, multiline = false) {
    const props = { id: `${id}-${key}`, value: value[key], maxLength: max, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [key]: event.target.value }) };
    return <div className="space-y-2"><label htmlFor={props.id} className="block text-sm font-semibold">{label}</label>{multiline ? <Textarea {...props} className="min-h-20" /> : <Input {...props} />}</div>;
  }
  return <div className="space-y-5">
    <p className="text-sm leading-6 text-muted-foreground">These questions are optional. Your organization can read your answers after submission; your assigned lawyer can read them if you allow lawyer sharing. They stay out of AI requests and generated documents.</p>
    {answer("immediate_concern", "Is there immediate danger or an urgent safety concern?")}
    {value.immediate_concern === "yes" ? <p role="status" className="rounded-lg bg-brand-warm-surface p-3 text-sm leading-6 text-brand-primary-dark">When saved on a submitted report, the organization receives an urgent review alert. Drafts stay private until you submit. This form is not monitored for emergencies; seek immediate help directly when safe.</p> : null}
    {text("safety_details", "Anything staff should know about your safety? (optional)", 1500, true)}
    {answer("safe_to_contact", "Is it safe for staff to contact you outside the app?")}
    {value.safe_to_contact === "yes" ? <div className="space-y-4">
      <div className="space-y-2"><label htmlFor={`${id}-channel`} className="block text-sm font-semibold">How would you prefer to hear from us?</label><select id={`${id}-channel`} className={selectStyle} value={value.contact_channel} onChange={event => onChange({ ...value, contact_channel: event.target.value as SurvivorIntake["contact_channel"] })}><option value="in_app">In-app messages only</option><option value="email">My account email</option></select></div>
      {value.contact_channel === "email" ? <>{text("contact_window", "When is contact safe? (optional)", 500)}<p className="text-xs leading-5 text-muted-foreground">Email notices use neutral wording. Contact times or confidentiality instructions pause automatic case emails so staff can arrange contact safely.</p></> : null}
    </div> : <p className="text-xs leading-5 text-muted-foreground">Case emails stay off until you explicitly choose email contact. You can still check messages in your case inbox. Account-security emails are separate.</p>}
    <details className="space-y-4"><summary className="cursor-pointer text-sm font-semibold text-brand-primary">More case details (optional)</summary>
      {text("harm_location", "Where did the harm occur? (country or region, if known)", 500)}
      <p className="text-xs leading-5 text-muted-foreground">No precise address is needed here. A lawyer will confirm which laws apply.</p>
      {text("desired_outcome", "What would you like help to achieve?", 1500, true)}
      {text("impact", "How has this affected you?", 1500, true)}
      {text("confidentiality", "Any confidentiality or contact instructions?", 500, true)}
      {answer("support_requested", "Would you like staff to discuss additional support with you?")}
      {text("support_details", "Any support or accessibility needs you want to share?", 500, true)}
    </details>
  </div>;
}
