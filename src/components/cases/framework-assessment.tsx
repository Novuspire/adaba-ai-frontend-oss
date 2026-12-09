"use client";
import { useId, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { browserApiRequest } from "@/lib/api/browser";
import { frameworkSchema, findingsSchema, type FrameworkData, type FrameworkFindings } from "@/features/framework-assessment/schema";

function emptyFindings(data:FrameworkData):FrameworkFindings {
 const rows=(name:"evidence"|"risk")=>Object.fromEntries(Object.keys(data.policy[name]).map(key=>[key,{rating:null,reason:""}]));
 return {evidence:rows("evidence"),risk:rows("risk"),urgent_flags:Object.fromEntries(Object.keys(data.policy.urgent_flags).map(key=>[key,null])),gaps:[],note:""};
}
const selectStyle="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";
export function FrameworkAssessment({caseId,onSaved}:{caseId:string;onSaved?:()=>void}){
 const client=useQueryClient(),id=useId(),reduced=useReducedMotion();
 const query=useQuery({queryKey:["framework-assessment",caseId],queryFn:async({signal})=>frameworkSchema.parse(await browserApiRequest(`/api/review/cases/${caseId}/framework-assessment`,{signal})),retry:false,refetchOnWindowFocus:false});
 const [draft,setDraft]=useState<FrameworkFindings|null>(null),[base,setBase]=useState<{version:number;snapshot:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const attempt=useRef<{body:string;id:string}|null>(null);
 const data=query.data,review=data?.review,result=review?.result;
 async function save(){
  if(!draft||!base||busy)return;
  const parsed=findingsSchema.safeParse(draft);
  if(!parsed.success||[...Object.values(draft.evidence),...Object.values(draft.risk)].some(row=>row.rating!==null&&row.reason.trim().length<8)){setError("Explain each rated category and add a review note (at least 8 characters). Unknown findings can remain unassessed.");return;}
  const payload={...parsed.data,expected_version:base.version,expected_snapshot:base.snapshot};const body=JSON.stringify(payload);
  if(attempt.current?.body!==body)attempt.current={body,id:crypto.randomUUID()};
  setBusy(true);setError("");
  try{
   const saved=frameworkSchema.parse(await browserApiRequest(`/api/review/cases/${caseId}/framework-assessment`,{method:"POST",body:JSON.stringify({...payload,request_id:attempt.current.id})}));
   client.setQueryData(["framework-assessment",caseId],saved);setDraft(null);setBase(null);attempt.current=null;setNotice("Assessment saved. Legal readiness remains a separate human decision.");
   void client.invalidateQueries({queryKey:["case-progress",caseId]});onSaved?.();
  }catch(cause){setError(cause instanceof Error?cause.message:"Assessment could not be saved. Your draft is still here.");}finally{setBusy(false);}
 }
 return <section aria-labelledby={`${id}-title`} className="@container space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
  <h2 id={`${id}-title`} className="font-heading text-lg font-bold text-brand-primary-dark">Evidence and risk assessment</h2>
  {query.isPending?<p role="status" className="text-sm">Loading assessment…</p>:!data?<div role="alert" className="space-y-2 text-sm"><p>Assessment could not be loaded.</p><Button variant="outline" onClick={()=>void query.refetch()}>Retry</Button></div>:<>
   {review?.stale?<p role="alert" className="rounded-lg bg-brand-warm-surface p-3 text-sm text-brand-primary-dark">Case information changed after this assessment. These are previous findings; review them again before relying on them.</p>:null}
   <motion.dl key={review?.id??"initial"} initial={reduced?false:{opacity:0.85}} animate={{opacity:1}} transition={{duration:reduced?0:0.2}} className="grid gap-x-5 gap-y-3 rounded-lg bg-brand-blue-surface p-4 text-sm @xs:grid-cols-2">
    <div>
     <dt className="text-brand-primary">Evidence completeness{review?.stale?" · previous":""}</dt>
     <dd className="mt-1">
      <p className="font-heading text-base font-bold">{!result?"Not assessed":result.evidence.score===null?`${result.evidence.lower_bound}–${result.evidence.upper_bound} / 100 · incomplete`:`${result.evidence.score} / 100 · ${result.evidence.rating}`}</p>
      {result?<p className="mt-1 text-xs text-brand-primary-dark">{result.evidence.coverage}% of category weight assessed</p>:null}
     </dd>
    </div>
    <div>
     <dt className="text-brand-primary">Survivor risk{review?.stale?" · previous":""}</dt>
     <dd className="mt-1">
      <p className={`font-heading text-base font-bold ${result?.risk.level==="High"?"text-emergency":"text-brand-primary-dark"}`}>{result?.risk.level??"Not assessed"}{result?.risk.urgent_override?" · urgent override":""}</p>
      {result?<p className="mt-1 text-xs text-brand-primary-dark">Priority index {result.risk.score??`${result.risk.lower_bound}–${result.risk.upper_bound}`} / 100 · {result.risk.screen_complete?"screen complete":"screen incomplete"}</p>:null}
     </dd>
    </div>
   </motion.dl>
   <dl className="space-y-3 text-sm">
    <div><dt className="text-muted-foreground">Legal readiness</dt><dd className="mt-0.5 font-semibold">{data.legal_readiness.label}</dd></div>
    <div><dt className="text-muted-foreground">Next action</dt><dd className="mt-0.5 leading-5">{result?.next_action??"Check safety concerns and identify what’s missing."}</dd></div>
    {review?<div><dt className="text-muted-foreground">{result?.risk.level==="High"?"Urgent review target":"Review target"}</dt><dd className="mt-0.5 font-semibold">{result?.risk.level==="High"?"Now":new Date(review.review_target_at).toLocaleString("en-GB")}</dd></div>:null}
   </dl>
   <div className="divide-y divide-border border-t border-border">
    {result?.gaps.length?<details><summary className="cursor-pointer rounded-md py-2.5 text-sm font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-ring">Information gaps ({result.gaps.length})</summary><ul className="mb-3 list-disc space-y-1 pl-5 text-sm">{result.gaps.map((gap,index)=><li key={index}>{gap}</li>)}</ul></details>:null}
    <details>
     <summary className="cursor-pointer rounded-md py-2.5 text-sm font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-ring">How to read this assessment</summary>
     <div className="space-y-2 pb-2 text-sm leading-5 text-muted-foreground">
      <p>Adaba scores the reviewer’s findings using the internal policy. Completeness measures available material. Assess credibility separately and leave unknowns unassessed. Risk ratings cannot predict future harm.</p>
      <p>{data.inventory.evidence_count} evidence items · {data.inventory.files_with_checksum} files with stored checksums · {data.inventory.accepted_items} accepted in human review. {data.inventory.attachment_analysis}</p>
      {review?<p>Recorded {new Date(review.at).toLocaleString("en-GB")} · {result?.policy_version}. Review targets do not send referrals or notify emergency services.</p>:null}
     </div>
    </details>
   </div>
   {draft&&base?<form className="space-y-5 border-t border-border pt-4" onSubmit={event=>{event.preventDefault();void save();}}>
    <fieldset disabled={busy||!data.can_edit} className="min-w-0 space-y-5"><legend className="sr-only">Review assessment findings</legend>
     <div className="space-y-3"><h3 className="font-heading text-base font-semibold">Urgent safeguarding indicators</h3><p className="text-sm leading-6">A reported concern triggers urgent human review even with little evidence. You can save an urgent concern now and complete the other domains later. Do not wait for a score or legal-library response.</p>{Object.entries(data.policy.urgent_flags).map(([key,label])=><div key={key}><label htmlFor={`${id}-flag-${key}`} className="mb-1 block text-sm">{label}</label><select id={`${id}-flag-${key}`} className={selectStyle} value={draft.urgent_flags[key]===null?"":String(draft.urgent_flags[key])} onChange={event=>setDraft({...draft,urgent_flags:{...draft.urgent_flags,[key]:event.target.value===""?null:event.target.value==="true"}})}><option value="">Unknown / not assessed</option><option value="false">Assessed: not currently identified</option><option value="true">Reported concern: urgent review</option></select></div>)}</div>
     {(["risk","evidence"] as const).map(group=><details key={group} className="space-y-3"><summary className="cursor-pointer font-heading text-base font-semibold">{group==="risk"?"Survivor risk domains":"Evidence completeness categories"}</summary>
      <p className="text-xs leading-5 text-muted-foreground">{Object.entries(group==="risk"?data.policy.risk_scale:data.policy.evidence_scale).map(([n,label])=>`${n}: ${label}`).join(" · ")}. Unknown is recorded separately.</p>
      {Object.entries(data.policy[group]).map(([key,spec])=><div key={key} className="space-y-2 border-b border-border pb-4">
       <label htmlFor={`${id}-${group}-${key}`} className="block text-sm font-semibold">{spec.label} · {spec.weight}%</label><p className="text-xs leading-5 text-muted-foreground">{spec.guidance}</p>
       <select id={`${id}-${group}-${key}`} className={selectStyle} value={draft[group][key].rating??""} onChange={event=>setDraft({...draft,[group]:{...draft[group],[key]:{...draft[group][key],rating:event.target.value===""?null:Number(event.target.value)}}})}><option value="">Unknown / not assessed</option>{[0,1,2,3].map(n=><option key={n} value={n}>{n} — {(group==="risk"?data.policy.risk_scale:data.policy.evidence_scale)[String(n)]}</option>)}</select>
       <label className="block text-xs" htmlFor={`${id}-${group}-${key}-reason`}>Basis and remaining gaps</label><Textarea id={`${id}-${group}-${key}-reason`} value={draft[group][key].reason} required={draft[group][key].rating!==null} minLength={draft[group][key].rating!==null?8:undefined} maxLength={1500} className="min-h-20" onChange={event=>setDraft({...draft,[group]:{...draft[group],[key]:{...draft[group][key],reason:event.target.value}}})}/>
      </div>)}
     </details>)}
     <label htmlFor={`${id}-note`} className="block text-sm font-semibold">Reviewer rationale and safe next steps</label><Textarea id={`${id}-note`} required minLength={8} maxLength={3000} value={draft.note} onChange={event=>setDraft({...draft,note:event.target.value})}/>
     <p className="text-xs leading-5 text-muted-foreground">Internal staff/lawyer record. Preserve attribution and uncertainty. No automated credibility, authenticity or diagnosis claims.</p>
     <div className="flex flex-wrap gap-3"><Button type="submit" loading={busy}>Save assessment</Button><Button type="button" variant="outline" onClick={()=>{setDraft(null);setBase(null);setError("");}}>Cancel</Button></div>
    </fieldset>
   </form>:data.can_edit?<Button onClick={()=>{setDraft(review?.findings??emptyFindings(data));setBase({version:data.version,snapshot:data.snapshot_digest});setError("");setNotice("");}}>Review assessment</Button>:<p className="text-sm">This case is read-only.</p>}
  </>}
  {error?<p role="alert" className="text-sm text-destructive">{error}</p>:null}{notice?<p role="status" className="text-sm text-success">{notice}</p>:null}
 </section>;
}
