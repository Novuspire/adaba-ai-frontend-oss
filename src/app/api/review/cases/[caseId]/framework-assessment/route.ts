import { NextResponse } from "next/server";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { uuidSchema } from "@/lib/api/schemas";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { requireDocumentAccess } from "@/features/preparation/server";
import { readInvitationBody } from "@/features/invitations/request";
import { frameworkSchema,frameworkSaveSchema } from "@/features/framework-assessment/schema";
type Context={params:Promise<{caseId:string}>};
async function forward(request:Request,context:Context,save=false){
 await requireDocumentAccess();const id=uuidSchema.parse((await context.params).caseId);
 if(save)requireSameOrigin(request);
 const body=save?JSON.stringify(frameworkSaveSchema.parse(await readInvitationBody(request,60000))):undefined;
 const data=await authenticatedRequest(`/review/cases/${id}/framework-assessment`,{method:save?"POST":"GET",body,cache:"no-store"},{persistRefresh:true});
 return NextResponse.json(frameworkSchema.parse(data),{headers:{"Cache-Control":"private, no-store"}});
}
export function GET(request:Request,context:Context){return withApiRoute(()=>forward(request,context));}
export function POST(request:Request,context:Context){return withApiRoute(()=>forward(request,context,true));}
