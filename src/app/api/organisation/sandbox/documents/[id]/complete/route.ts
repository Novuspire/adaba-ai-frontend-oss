import { libraryUploadProxy } from "@/lib/ai/library-upload-proxy";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return libraryUploadProxy(request, (await params).id, true);
}
