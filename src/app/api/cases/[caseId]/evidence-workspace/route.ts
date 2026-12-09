import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedRequest } from "@/lib/auth/dal";
import { withApiRoute } from "@/lib/api/route";
import { evidenceWorkspaceSchema } from "@/features/case-review/schemas";
export function GET(_r:Request,c:{params:Promise<{caseId:string}>}){return withApiRoute(async()=>{const id=z.string().uuid().parse((await c.params).caseId);return NextResponse.json(evidenceWorkspaceSchema.parse(await authenticatedRequest(`/cases/${id}/evidence-workspace`,{cache:"no-store"},{persistRefresh:true})),{headers:{"Cache-Control":"private, no-store"}});});}
