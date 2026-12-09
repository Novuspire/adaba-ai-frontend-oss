"use client";
import { RecordedTestimonyAudio } from "./recorded-testimony-audio";
import { CaseStoryEditor } from "@/components/cases/case-story-editor";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CircleHelp, Download, LockKeyhole, Play, Pause, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { browserApiRequest } from "@/lib/api/browser";
import { testimonyWorkspaceSchema } from "@/features/case-review/schemas";
import { loadCaseFile, downloadCaseFile } from "@/features/cases/files";
import { sendCaseMessage } from "@/features/case-messaging/api";
function time(seconds:number){return Number.isFinite(seconds)?`${Math.floor(seconds/60).toString().padStart(2,"0")}:${Math.floor(seconds%60).toString().padStart(2,"0")}`:"00:00";}
function TestimonyAudio({caseId,assetId}:{caseId:string;assetId:string}){
 const audio=useRef<HTMLAudioElement>(null);const [url,setUrl]=useState("");const [peaks,setPeaks]=useState<number[]>([]);const [duration,setDuration]=useState(0);const [current,setCurrent]=useState(0);const [playing,setPlaying]=useState(false);const [error,setError]=useState("");
 useEffect(()=>{let objectUrl="";const controller=new AbortController();void loadCaseFile(caseId,assetId,controller.signal,true).then(async blob=>{if(controller.signal.aborted)return;objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);const context=new AudioContext();try{const decoded=await context.decodeAudioData(await blob.arrayBuffer());if(controller.signal.aborted)return;const samples=decoded.getChannelData(0);setPeaks(Array.from({length:32},(_,index)=>{const start=Math.floor(index*samples.length/32),end=Math.floor((index+1)*samples.length/32);let peak=0;for(let i=start;i<end;i+=32)peak=Math.max(peak,Math.abs(samples[i]));return peak;}));}finally{await context.close();}}).catch(()=>{if(!controller.signal.aborted)setError("Audio preview could not be loaded. Use Download audio to open the original file.");});return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};},[caseId,assetId]);
 return <div className="mt-5 flex items-center gap-4 rounded-xl border border-border bg-brand-blue-surface/30 p-4"><Button size="icon" variant="secondary" aria-label={playing?"Pause testimony audio":"Play testimony audio"} disabled={!url} onClick={()=>{if(!audio.current)return;if(playing)audio.current.pause();else void audio.current.play().catch(()=>setError("Audio could not be played."));}}>{playing?<Pause className="size-4"/>:<Play className="size-4"/>}</Button><div className="relative flex min-h-8 flex-1 items-center justify-between gap-1" aria-hidden="true">{peaks.map((peak,i)=><span key={i} className="w-1 rounded-full bg-brand-primary/45" style={{height:`${Math.max(4,peak*32)}px`}}/>)}{!peaks.length?<span className="text-xs text-muted-foreground">{error||"Loading audio…"}</span>:null}</div><span className="font-mono text-xs text-muted-foreground">{time(playing?current:duration)}</span><audio ref={audio} src={url||undefined} onLoadedMetadata={()=>setDuration(audio.current?.duration??0)} onTimeUpdate={()=>setCurrent(audio.current?.currentTime??0)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} /></div>;
}
export function LawyerCaseTestimony({caseId,onEvidence}:{caseId:string;onEvidence:()=>void}){
 const client=useQueryClient();const queryKey=["testimony-workspace",caseId];
 const query=useQuery({queryKey,queryFn:async({signal})=>testimonyWorkspaceSchema.parse(await browserApiRequest(`/api/legal/cases/${caseId}/workspace/testimony`,{signal}))});
 const [notes,setNotes]=useState<string|null>(null);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [requesting,setRequesting]=useState(false);const [question,setQuestion]=useState("");const retry=useRef<{text:string;id:string}|null>(null);
 if(query.isPending)return <p role="status">Loading testimony…</p>;
 if(query.isError||!query.data)return <div role="alert"><p>Testimony could not be loaded.</p><Button onClick={()=>void query.refetch()}>Retry testimony</Button></div>;
 const data=query.data;const written=data.testimonies.filter(t=>t.text?.trim());const audio=data.testimonies.find(t=>t.media?.mime.startsWith("audio/"));const content=written.map(t=>t.text).join("\n\n");
 async function save(reviewed:boolean){if(!data||busy)return;setBusy(true);setNotice("");try{const next=testimonyWorkspaceSchema.parse(await browserApiRequest(`/api/legal/cases/${caseId}/workspace/testimony`,{method:"PUT",body:JSON.stringify({expected_version:data.version,private_notes:notes??data.private_notes,reviewed})}));client.setQueryData(queryKey,next);setNotes(null);setNotice(reviewed?"Testimony review saved.":"Private notes saved.");}catch(error){setNotice(error instanceof Error?error.message:"Review could not be saved.");}finally{setBusy(false);}}
 async function send(){if(!data||busy||!question.trim())return;setBusy(true);setNotice("");const text=question.trim();if(retry.current?.text!==text)retry.current={text,id:crypto.randomUUID()};try{await sendCaseMessage(caseId,{content:`Testimony clarification requested\n\n${text}`,request_id:retry.current.id,assignment_token:data.assignment_token});retry.current=null;setQuestion("");setRequesting(false);await query.refetch();await client.invalidateQueries({queryKey:["case-communication",caseId]});setNotice("Clarification request sent to the survivor.");}catch(error){setNotice(error instanceof Error?error.message:"Request could not be sent.");}finally{setBusy(false);}}
 const reviewStatus = [
  ["Transcript", content ? "Ready" : "Not supplied"],
  ["Audio", audio || data.recordings.length ? "Available" : "Not supplied"],
  ["Lawyer review", data.reviewed_at ? "Reviewed" : "Pending"],
 ];
 return (
  <section aria-label="Testimony review" className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
   <div className="grid min-w-0 gap-4">
    <Card className="gap-4 p-4 shadow-none sm:p-6">
     <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
       <h2 className="font-heading text-xl font-bold">Survivor testimony</h2>
       <p className="mt-1 text-xs text-muted-foreground">
        {data.testimonies[0] ? `Submitted ${new Date(data.testimonies[0].submitted_at).toLocaleDateString("en-GB", {day:"2-digit",month:"short",year:"numeric"})}` : "Submission date unavailable"}
       </p>
      </div>
      {audio?.media || !data.recordings.length ? (
       <Button variant="outline" size="sm" disabled={!audio?.media || busy} onClick={() => {
        if (audio?.media) void downloadCaseFile(caseId,audio.media.id,audio.media.filename,true).catch(() => setNotice("Audio could not be downloaded."));
       }}><Download aria-hidden="true" />Download audio</Button>
      ) : null}
     </header>
     <section aria-labelledby="testimony-transcript" className="border-t border-border pt-4">
      <div className="flex flex-wrap items-center gap-2">
       <h3 id="testimony-transcript" className="font-heading font-semibold">Current transcript</h3>
       {content ? <span className="text-xs text-muted-foreground">Survivor-submitted</span> : null}
      </div>
      <p className="mt-2 max-w-[68ch] whitespace-pre-wrap break-words text-sm leading-7">
       {content || "No written transcript. Listen to any audio or request clarification."}
      </p>
     </section>
     {data.recordings.length ? (
      <div className="space-y-3 border-t border-border pt-4">
       {data.recordings.map(section => <RecordedTestimonyAudio key={section.id} caseId={caseId} sectionId={section.id} label={`Recording ${[...new Set(data.recordings.map(item => item.recording_id))].indexOf(section.recording_id) + 1} · Part ${section.index + 1}`} />)}
      </div>
     ) : null}
     {audio?.media ? <TestimonyAudio caseId={caseId} assetId={audio.media.id} /> : null}
    </Card>
    <Card className="gap-4 p-4 shadow-none sm:p-6">
     <section aria-labelledby="testimony-clarifications">
      <h2 id="testimony-clarifications" className="font-heading font-semibold">Clarifications &amp; updates ({data.clarifications.length})</h2>
      {data.clarifications.length ? (
       <ol className="mt-3 space-y-4 border-l border-border pl-4">
        {data.clarifications.map(message => <li key={message.id}>
         <p className="text-xs font-semibold">{message.sender_label} · {new Date(message.at).toLocaleString("en-GB")}</p>
         <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>
        </li>)}
       </ol>
      ) : <p className="mt-1 text-sm text-muted-foreground">No clarifications yet.</p>}
     </section>
     <div className="border-t border-border pt-4"><CaseStoryEditor caseId={caseId} readOnly /></div>
    </Card>
   </div>
   <div className="grid min-w-0 gap-4">
    <Card className="gap-4 p-4 shadow-none sm:p-6">
     <div>
      <h2 className="font-heading text-base font-semibold">Review status</h2>
      <dl className="mt-2 divide-y divide-border text-sm">
       {reviewStatus.map(([label, status]) => <div key={label} className="flex items-center justify-between gap-3 py-2">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="text-right font-medium">{status}</dd>
       </div>)}
      </dl>
     </div>
     <div className="flex flex-wrap gap-2 border-t border-border pt-4">
      <Button size="sm" disabled={busy||Boolean(data.reviewed_at)} onClick={() => void save(true)}><CheckCircle2 aria-hidden="true"/>{data.reviewed_at?"Reviewed":"Mark reviewed"}</Button>
      <Button size="sm" variant="outline" disabled={!data.can_send||busy} onClick={() => setRequesting(true)}><CircleHelp aria-hidden="true"/>Request clarification</Button>
      <Button size="sm" variant="ghost" onClick={onEvidence}>Continue to evidence<ArrowRight aria-hidden="true"/></Button>
     </div>
    </Card>
    <Card className="gap-3 p-4 shadow-none sm:p-6">
     <h2 className="flex items-center gap-2 font-heading font-semibold"><LockKeyhole aria-hidden="true" className="size-4 text-brand-primary" />Private notes</h2>
     <label className="sr-only" htmlFor={`private-notes-${caseId}`}>Private testimony notes</label>
     <Textarea id={`private-notes-${caseId}`} aria-describedby="testimony-notes-privacy" disabled={busy} maxLength={500} value={notes??data.private_notes} onChange={event=>setNotes(event.target.value)} placeholder="Add a private note…" className="min-h-28"/>
     <div className="flex flex-wrap items-start justify-between gap-2 text-xs text-muted-foreground">
      <p id="testimony-notes-privacy">Only you can see these.</p>
      <p>{(notes??data.private_notes).length}/500</p>
     </div>
     <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">{data.saved_at?`Saved ${new Date(data.saved_at).toLocaleString("en-GB")}`:"Not saved yet"}</p>
      <Button size="sm" variant="outline" disabled={busy||notes===null||notes===data.private_notes} onClick={() => void save(Boolean(data.reviewed_at))}>Save notes</Button>
     </div>
    </Card>
    {notice ? <p role="status" className="text-sm">{notice}</p> : null}
   </div>
   <Dialog open={requesting} onOpenChange={setRequesting}>
    <DialogContent>
     <DialogHeader><DialogTitle>Request testimony clarification</DialogTitle><DialogDescription>Your question goes to the survivor in Messages.</DialogDescription></DialogHeader>
     <form className="space-y-4" onSubmit={event=>{event.preventDefault();void send();}}>
      <label className="block space-y-2 text-sm">What would you like to clarify?<Textarea required maxLength={3000} value={question} onChange={event=>setQuestion(event.target.value)}/></label>
      <Button type="submit" disabled={busy||!question.trim()}>Send clarification request</Button>
     </form>
    </DialogContent>
   </Dialog>
  </section>
 );
}
