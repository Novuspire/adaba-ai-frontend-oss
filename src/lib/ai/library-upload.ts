import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";
import type { ReferenceDetails } from "@/features/library/schema";

export const LIBRARY_MAX_FILE = 50 * 1024 * 1024;
export const LIBRARY_UPLOAD_PATH = "/api/organisation/sandbox/documents";
export type LibraryUploadJob = {
  id: string; filename: string; size_bytes: number;
  status: "awaiting_upload" | "queued" | "processing" | "accepted" | "failed" | "unconfirmed";
  message: string; receiptId?: string;
};
type Reservation = LibraryUploadJob & { upload: { url: string; fields: Record<string, string> } };

export function uploadToStorage(upload: Reservation["upload"], file: File, signal: AbortSignal, progress: (value: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const url = new URL(upload.url);
    if (url.protocol !== "https:") { reject(new Error("The upload address is invalid.")); return; }
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    function finish(error?: Error) {
      signal.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    }
    xhr.open("POST", url.toString());
    xhr.timeout = 10 * 60 * 1000;
    xhr.withCredentials = false;
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.min(99, Math.round(event.loaded / event.total * 100))); };
    xhr.onload = () => finish(xhr.status >= 200 && xhr.status < 300 ? undefined : new ApiError("The file could not be uploaded. Select it again to retry.", xhr.status || 503));
    xhr.onerror = xhr.ontimeout = () => finish(new ApiError("The upload was interrupted. Select the document again.", 503));
    xhr.onabort = () => finish(new DOMException("Upload cancelled", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) { finish(new DOMException("Upload cancelled", "AbortError")); return; }
    const form = new FormData();
    for (const [key, value] of Object.entries(upload.fields)) form.append(key, value);
    form.append("file", file);
    xhr.send(form);
  });
}

export async function stageLibraryDocument(id: string, file: File, signal: AbortSignal, progress: (value: number) => void, details?: ReferenceDetails, replacesId?: string): Promise<LibraryUploadJob> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const reservation = await browserApiRequest<Reservation>(LIBRARY_UPLOAD_PATH, { method: "POST", signal,
    body: JSON.stringify({ request_id: id, filename: file.name, size_bytes: file.size, sha256, ...(details ? { details } : {}), ...(replacesId ? { replaces_id: replacesId } : {}) }) });
  await uploadToStorage(reservation.upload, file, signal, progress);
  return browserApiRequest<LibraryUploadJob>(`${LIBRARY_UPLOAD_PATH}/${id}/complete`, { method: "POST", signal });
}
