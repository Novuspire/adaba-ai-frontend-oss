"use client";
import { useEffect, useState, type SetStateAction } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Case } from "@/features/cases/types";
import { chronologySchema } from "@/features/timeline/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { postEvidence } from "@/features/evidence/api";
import { fetchCaseThread, sendCaseMessage } from "@/features/case-messaging/api";
import { Button } from "@/components/ui/button";
import { CaseTimelineTab } from "./timeline/case-timeline-tab";
import { LiveTimelineContext } from "./timeline/live-timeline-context";
import { emptyMissingIncidentDraft, type MissingIncidentDraft, type TimelineEvent } from "./timeline/types";

export function LiveCaseTimelineTab({ report, advisor, onDirtyChange }: { report: Case; advisor?: {name:string;initials:string}; onMessages: () => void; onDirtyChange?: (dirty: boolean) => void }) {
  const client = useQueryClient();
  const [edits, setEdits] = useState<TimelineEvent[] | null>(null);
  const [editBase, setEditBase] = useState<{version:number;story_version?:number;assessment_id:string|null} | null>(null);
  const [incident, setIncident] = useState<MissingIncidentDraft | null>(null);
  const [responses, setResponses] = useState<Record<string,string> | null>(null);
  const [uploaded, setUploaded] = useState<{id:string;label:string;link?:string|null}[]>([]);
  const [busy, setBusy] = useState(false), [notice,setNotice] = useState("");
  const query = useQuery({ queryKey:["case-timeline",report.id],queryFn:async({signal})=>chronologySchema.parse(await browserApiRequest(`/api/cases/${report.id}/timeline`,{signal})),refetchOnWindowFocus:false });
  const thread = useQuery({queryKey:["case-communication",report.id,report.user_id],queryFn:({signal})=>fetchCaseThread(report.id,signal),enabled:report.status!=="draft",retry:false});
  const evidence = [...report.evidences.map(item=>({id:item.id,label:`${item.media?.original_filename ?? item.link ?? "Evidence"} · ${item.id.slice(0,6)}`,link:item.link})),...uploaded];
  const data = query.data;
  function beginEdit() { if(data)setEditBase(current=>current??{version:data.version,story_version:data.story_version,assessment_id:data.assessment_id}); }
  const base: TimelineEvent[] = (data?.events ?? []).map(event=>{
    const linked = evidence.filter(item=>event.evidence_ids?.includes(item.id));
    const request = thread.data?.messages.filter(message=>!message.from_me && message.text.startsWith("Clarification requested") && message.text.includes(event.text)).at(-1);
    const answered = request && thread.data?.messages.some(message=>message.from_me && Date.parse(message.at)>Date.parse(request.at) && message.text.includes(`[Timeline event ${event.id}]`));
    return {id:event.id,timeReference:event.time_anchor ? `Recorded ${event.recorded_at ? new Date(event.recorded_at).toLocaleString("en-GB", {timeZone:event.time_zone||"UTC"}) : event.time_anchor} (${event.time_zone||"UTC"})` : undefined,dateLabel:event.reported_time??"Date uncertain",title:event.title??event.text.slice(0,100),description:event.text,time:event.time??undefined,location:event.location??undefined,status:request&&!answered?"clarification":"complete",source:event.source==="ai_suggestion"||data?.status==="ai_draft"?"generated":"survivor",attachments:linked.filter(item=>!item.link).map(item=>item.label),evidenceLinks:linked.filter(item=>item.link).map(item=>item.link!),evidenceIds:event.evidence_ids??[],linkedEvidenceCount:linked.length,advisorNote:request?.text,clarification:request?{request:request.text,askedAt:new Date(request.at).toLocaleString()}:undefined};
  });
  const events=edits??base;
  const draft=incident??data?.editor_state?.incident??emptyMissingIncidentDraft;
  const answers=responses??data?.editor_state?.responses??{};
  const dirty=edits!==null||incident!==null||responses!==null;
  useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false);},[dirty,onDirtyChange]);
  useEffect(()=>{if(!dirty)return;const handler=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener("beforeunload",handler);return()=>window.removeEventListener("beforeunload",handler);},[dirty]);
  async function save(status:"private_draft"|"survivor_confirmed") {
    if(!data||busy||!data.can_edit)return false;
    setBusy(true);setNotice("");
    try {
      const result=chronologySchema.parse(await browserApiRequest(`/api/cases/${report.id}/timeline`,{method:"PUT",body:JSON.stringify({expected_version:(editBase??data).version,expected_story_version:(editBase??data).story_version,assessment_id:(editBase??data).assessment_id,status,editor_state:{incident:draft,responses:answers},events:events.map(event=>{
        const previous=data.events.find(item=>item.id===event.id);
        const ids=[...new Set([...(event.evidenceIds??[]),...evidence.filter(item=>event.attachments.includes(item.label)||event.evidenceLinks?.includes(item.link??"")).map(item=>item.id)])];
        const reportedTime = event.dateLabel === "Date uncertain" ? null : event.dateLabel;
        const timing = previous?.reported_time === reportedTime ? {} : {time_anchor:null,time_precision:"unknown",date_start:null,date_end:null,order_uncertain:true};
        return {...previous,...timing,id:event.id,text:event.description,title:event.title,reported_time:reportedTime,time:event.time??null,location:event.location??null,evidence_ids:ids,source:event.source==="generated"?"ai_suggestion":"survivor"};
      })})}));
      client.setQueryData(["case-timeline",report.id],result);void client.invalidateQueries({queryKey:["pending-report-tasks"]});setEdits(null);setEditBase(null);setIncident(null);setResponses(null);void client.invalidateQueries({queryKey:["survivor-case-snapshot",report.id]});setNotice(status==="private_draft"?"Private timeline draft saved.":"Timeline confirmed and saved.");return true;
    } catch(error){setNotice(error instanceof Error?error.message:"Your changes could not be saved.");return false;}finally{setBusy(false);}
  }
  if(query.isPending)return <p role="status">Loading timeline…</p>;
  if(query.isError||!data)return <div role="alert"><p>Timeline could not be loaded.</p><Button onClick={()=>void query.refetch()}>Retry</Button></div>;
  function changeEvents(value:SetStateAction<TimelineEvent[]>) {if(data?.can_edit){beginEdit();setEdits(typeof value==="function"?value(events):value);}}
  return <LiveTimelineContext value={{canEdit:data.can_edit,existingEvidence:evidence,beginEdit,cancelEdit:()=>{if(!dirty)setEditBase(null);},saveDraft:async()=>{if(!await save("private_draft"))throw new Error("Private draft could not be saved. Your edits are still here.");},upload:async(files)=>{
    const names:string[]=[];
    for(const file of files){const item=await postEvidence(report.id,{file,client_id:crypto.randomUUID()});const label=`${item.media?.original_filename??file.name} · ${item.id.slice(0,6)}`;setUploaded(current=>[...current,{id:item.id,label}]);names.push(label);}
    return names;
  },addLink:async(link)=>{const item=await postEvidence(report.id,{link,client_id:crypto.randomUUID()});setUploaded(current=>[...current,{id:item.id,label:link,link}]);},sendResponse:async(id,text)=>{
    const current=await fetchCaseThread(report.id);
    await sendCaseMessage(report.id,{content:`[Timeline event ${id}]\n${text}`,request_id:crypto.randomUUID(),assignment_token:current.assignment_token});
    await client.invalidateQueries({queryKey:["case-communication",report.id]});
  }}}><div className="space-y-4"><div className="flex flex-wrap items-center gap-3"><Button variant="outline" disabled={busy||!data.can_edit} onClick={()=>void save("private_draft")}>Save draft</Button><Button disabled={busy||!data.can_edit||!events.length} onClick={()=>void save("survivor_confirmed")}>Confirm timeline</Button><span className="text-xs text-muted-foreground">{data.status.replaceAll("_"," ")} · {data.ordering_reason}</span></div>{notice?<p role="status" className="text-sm">{notice}</p>:null}<fieldset disabled={busy||!data.can_edit} className="min-w-0"><CaseTimelineTab caseNumber={report.case_no} advisor={advisor??{name:"Your assigned lawyer",initials:"LA"}} events={events} onEventsChange={changeEvents} responseDrafts={answers} onResponseDraftsChange={value=>{beginEdit();setResponses(typeof value==="function"?value(answers):value);}} missingIncidentDraft={draft} onMissingIncidentDraftChange={value=>{beginEdit();setIncident(typeof value==="function"?value(draft):value);}} /></fieldset></div></LiveTimelineContext>;
}
