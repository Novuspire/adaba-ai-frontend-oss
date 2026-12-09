import { resourceProxy } from "@/features/resources/proxy";
export function GET(request:Request){return resourceProxy(request);}
export function POST(request:Request){return resourceProxy(request);}
