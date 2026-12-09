import { resourceProxy } from "@/features/resources/proxy";
type Context={params:Promise<{path:string[]}>};
export async function GET(request:Request,context:Context){return resourceProxy(request,(await context.params).path);}
export async function PUT(request:Request,context:Context){return resourceProxy(request,(await context.params).path);}
