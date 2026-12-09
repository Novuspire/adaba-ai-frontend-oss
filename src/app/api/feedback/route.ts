import { feedbackProxy } from "@/features/feedback/proxy";
export function GET(request: Request) { return feedbackProxy(request); }
export function POST(request: Request) { return feedbackProxy(request); }
