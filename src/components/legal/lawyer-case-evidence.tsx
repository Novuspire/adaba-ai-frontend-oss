"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CaseEvidenceTab } from "@/components/survivor/cases/case-evidence-tab";
import type { EvidenceItem } from "@/components/survivor/cases/mock-evidence";
import { Button } from "@/components/ui/button";
import { browserApiRequest } from "@/lib/api/browser";
import { evidenceWorkspaceSchema } from "@/features/case-review/schemas";
export function LawyerCaseEvidence({ caseId }: { caseId:string }) {
 const router=useRouter(); const [verifying,setVerifying]=useState(false); const [notice,setNotice]=useState("");
 const client=useQueryClient();const key=["evidence-workspace",caseId];
 const retry=useRef<{ signature:string;id:string } | null>(null);
 const query=useQuery({queryKey:key,queryFn:async({signal})=>evidenceWorkspaceSchema.parse(await browserApiRequest(`/api/cases/${caseId}/evidence-workspace`,{signal}))});
 if(query.isPending)return <p role="status">Loading evidence…</p>;
 if(query.isError||!query.data)return <div role="alert"><p>Evidence could not be loaded.</p><Button onClick={()=>void query.refetch()}>Retry evidence</Button></div>;
 const data=query.data;
 const items:EvidenceItem[]=data.items.map(item=>({id:item.id,evidenceId:item.id,name:item.media?.original_filename??item.link??"Evidence",category:item.variant==="image"?"screenshots":item.variant==="document"?"documents":item.variant==="link"?"links":"audio",status:item.status,added:new Date(item.date_added).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})+" · "+new Date(item.date_added).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}),source:item.variant,caseNumber:data.case_no,live:{caseId,assetId:item.media?.id,mime:item.media?.mime_type,link:item.link,context:item.context,reviewer:true,addedAt:item.date_added},contextRequest:item.context_request?{requestedBy:"Assigned lawyer",requestedOn:new Date(item.context_request.at).toLocaleString("en-GB"),message:item.context_request.message}:undefined}));
 return <div className="space-y-4"><CaseEvidenceTab appearance="lawyer" itemsOverride={items} onReview={data.can_review?async(item,status,context)=>{
  const signature=JSON.stringify([caseId,item.id,item.status,status,context]);if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
  const next=evidenceWorkspaceSchema.parse(await browserApiRequest(`/api/legal/cases/${caseId}/workspace/evidence/${item.id}`,{method:"POST",body:JSON.stringify({request_id:retry.current.id,expected_status:item.status,status,context_request:context})}));
  client.setQueryData(key,next);retry.current=null;await client.invalidateQueries({queryKey:["case-communication",caseId]});
 }:undefined}/>
 <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5">
  <div><h2 className="font-heading font-semibold">Verify evidence</h2><p className="mt-1 text-sm text-muted-foreground">Resolve context requests and accept each item first.</p></div>
  <Button disabled={!data.can_review || verifying || !data.items.length || data.items.some(item=>item.status!=="accepted") || data.case_status==="evidence_verified"} onClick={async()=>{
   setVerifying(true);setNotice("");try{const next=evidenceWorkspaceSchema.parse(await browserApiRequest(`/api/legal/cases/${caseId}/workspace/evidence-verification`,{method:"POST",body:JSON.stringify({evidence_ids:data.items.map(item=>item.id)})}));client.setQueryData(key,next);setNotice("Evidence review completed. The case stage has been updated.");router.refresh();}catch(error){setNotice(error instanceof Error?error.message:"Evidence verification could not be saved.");}finally{setVerifying(false);}
  }}>{data.case_status==="evidence_verified"?"Evidence verified":verifying?"Saving…":"Mark evidence verified"}</Button>
 </div>{notice?<p role="status" className="text-sm">{notice}</p>:null}</div>;
}
