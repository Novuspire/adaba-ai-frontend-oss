import { afterEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/browser", () => ({ browserApiRequest: request }));
import { stageLibraryDocument, uploadToStorage } from "./library-upload";
let sent: FormData;
const instances: FakeXHR[] = [];
class FakeXHR {
  upload = { onprogress: vi.fn() };
  status = 201; timeout = 0; withCredentials = true;
  onload = () => {}; onabort = () => {}; onerror = () => {}; ontimeout = () => {};
  open = vi.fn();
  constructor() { instances.push(this); }
  send(body: FormData) { sent = body; this.upload.onprogress({ lengthComputable: true, loaded: 60, total: 100 }); queueMicrotask(() => this.onload()); }
  abort() { this.onabort(); }
}
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
it("hashes the selected file, uploads directly without cookies, then queues completion", async () => {
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  const file = new File(["Fictional sample"], "sample.txt");
  request.mockResolvedValueOnce({ id: "job", upload: { url: "https://example.s3.eu-north-1.amazonaws.com/", fields: { key: "staged", policy: "signed" } } })
    .mockResolvedValueOnce({ id: "job", status: "queued" });
  const progress = vi.fn();
  expect(await stageLibraryDocument("job", file, new AbortController().signal, progress)).toMatchObject({ status: "queued" });
  const metadata = JSON.parse(request.mock.calls[0][1].body);
  expect(metadata.sha256).toBe(createHash("sha256").update("Fictional sample").digest("hex"));
  expect(metadata.size_bytes).toBe(file.size);
  expect(sent.get("file")).toBeInstanceOf(File);
  expect([...sent.keys()]).toEqual(["key", "policy", "file"]);
  expect(instances.at(-1)!.withCredentials).toBe(false);
  expect(progress).toHaveBeenCalledWith(60);
  expect(request.mock.calls[1][0]).toBe("/api/organisation/sandbox/documents/job/complete");
});
it("refuses unencrypted storage URLs", async () => {
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  await expect(uploadToStorage({ url: "http://invalid.example", fields: {} }, new File(["x"], "x.txt"), new AbortController().signal, vi.fn())).rejects.toThrow("invalid");
});
it("does not upload or complete ingestion when cancelled", async () => {
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  const controller = new AbortController(); controller.abort();
  await expect(uploadToStorage({ url: "https://example.com", fields: {} }, new File(["x"], "x.txt"), controller.signal, vi.fn())).rejects.toThrow("cancelled");
});
