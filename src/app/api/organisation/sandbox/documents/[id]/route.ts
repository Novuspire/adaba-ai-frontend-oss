import { libraryUploadProxy } from "@/lib/ai/library-upload-proxy";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return libraryUploadProxy(request, (await params).id);
}
