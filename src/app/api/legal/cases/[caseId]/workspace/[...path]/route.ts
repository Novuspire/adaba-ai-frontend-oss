import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { readInvitationBody } from "@/features/invitations/request";
import { ApiError } from "@/lib/api/client";
type Context={params:Promise<{caseId:string;path:string[]}>};
async function forward(request:Request,context:Context){
 const {caseId,path}=await context.params;z.string().uuid().parse(caseId);
 let target:string;
 if(path.length===1&&path[0]==="testimony"&&["GET","PUT"].includes(request.method))target=`/legal/cases/${caseId}/testimony-workspace`;
 else if(path.length===1&&path[0]==="evidence-verification"&&request.method==="POST")target=`/legal/cases/${caseId}/evidence-verification`;
 else if(path.length===2&&path[0]==="evidence"&&request.method==="POST")target=`/legal/cases/${caseId}/evidence/${z.string().uuid().parse(path[1])}/review`;
 else throw new ApiError("This review action was not found.",404);
 let body:string|undefined;
 if(request.method!=="GET"){requireSameOrigin(request);body=JSON.stringify(await readInvitationBody(request,16384));}
 return NextResponse.json(await authenticatedRequest(target,{method:request.method,body,cache:"no-store"},{persistRefresh:true}),{headers:{"Cache-Control":"private, no-store"}});
}
export function GET(r:Request,c:Context){return withApiRoute(()=>forward(r,c));}
export function PUT(r:Request,c:Context){return withApiRoute(()=>forward(r,c));}
export function POST(r:Request,c:Context){return withApiRoute(()=>forward(r,c));}
