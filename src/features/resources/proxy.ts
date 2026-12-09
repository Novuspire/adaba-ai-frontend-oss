import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedDownload, authenticatedRequest, requireCurrentUser, requireDashboardAccess } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { ApiError } from "@/lib/api/client";
export function resourceProxy(request:Request,parts:string[]=[]) {
 return withApiRoute(async()=>{
  await requireCurrentUser();
  if(parts.length)z.uuid().parse(parts[0]);
  const file=parts.length===3&&parts[1]==="files"&&["cover","document"].includes(parts[2]);
  if(parts.length>1&&!file)throw new ApiError("Resource route not found.",404);
  const method=request.method;
  if(file&&method!=="GET"||method==="PUT"&&parts.length!==1||method==="POST"&&parts.length)throw new ApiError("Method not allowed.",405);
  const manage=new URL(request.url).searchParams.get("manage")==="true";
  if(manage||method!=="GET")await requireDashboardAccess("organisation");
  const path=`/resources${parts.length?`/${parts.join("/")}`:""}${manage&&!parts.length?"?manage=true":""}`;
  const headers={"Cache-Control":"private, no-store"};
  if(file){
   const result=await authenticatedDownload(path);
   const type=result.contentType||"application/octet-stream";
   return new NextResponse(result.bytes,{headers:{...headers,"Content-Type":type,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","Content-Disposition":parts[2]==="cover"?'inline; filename="cover.png"':`attachment; filename="resource.${type.includes("pdf")?"pdf":"docx"}"`}});
  }
  const init:RequestInit={method,cache:"no-store"};
  if(method!=="GET"){
   requireSameOrigin(request);
   const type=request.headers.get("content-type")||"";
   if(!type.startsWith("multipart/form-data;"))throw new ApiError("Use the resource editor.",415);
   const reader=request.body?.getReader();if(!reader)throw new ApiError("Resource details are required.",422);
   const chunks:Uint8Array[]=[];let size=0;
   try{while(true){const{done,value}=await reader.read();if(done)break;size+=value.length;if(size>3000000){await reader.cancel();throw new ApiError("Keep attachments under 3 MB in total.",413);}chunks.push(value);}}finally{reader.releaseLock();}
   init.body=await new Response(new Uint8Array(Buffer.concat(chunks)),{headers:{"Content-Type":type}}).formData();
  }
  return NextResponse.json(await authenticatedRequest(path,init,{persistRefresh:true}),{headers,status:method==="POST"?201:200});
 });
}
