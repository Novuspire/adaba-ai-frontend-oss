import "server-only";
import { authenticatedRequest, requireDashboardAccess } from "@/lib/auth/dal";
import { resourcesSchema } from "./schema";
export async function loadResources(manage=false) {
  await requireDashboardAccess(manage?"organisation":"survivor");
  try {return {initial:resourcesSchema.parse(await authenticatedRequest(`/resources${manage?"?manage=true":""}`,{cache:"no-store"})),error:null};}
  catch(e){return {initial:null,error:e instanceof Error?e.message:"Resources could not be loaded."};}
}
