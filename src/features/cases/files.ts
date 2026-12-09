import { caseFileUrl } from "./presentation";
export async function loadCaseFile(caseId: string, assetId: string, signal?: AbortSignal, reviewer = false) {
  const response = await fetch(reviewer ? `/api/review/cases/${caseId}/files/${assetId}` : caseFileUrl(caseId, assetId), { signal, cache: "no-store" });
  if (!response.ok) throw new Error(response.status === 401 ? "Please sign in again to open this file." : "This file could not be loaded. Please retry.");
  return response.blob();
}
export async function downloadCaseFile(caseId: string, assetId: string, name: string, reviewer = false) {
  const blob = await loadCaseFile(caseId, assetId, undefined, reviewer);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
