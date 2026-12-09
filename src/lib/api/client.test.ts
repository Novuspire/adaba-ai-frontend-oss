import { HttpResponse, delay, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { ApiError, apiRequest } from "@/lib/api/client";

const API_URL = "http://127.0.0.1:8000";
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  delete process.env.ADABA_API_TIMEOUT_MS;
});
afterAll(() => server.close());

describe("apiRequest", () => {
  it("preserves binary downloads without converting their bytes to text", async () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0, 255, 128]);
    server.use(http.get(`${API_URL}/document`, () => new HttpResponse(bytes, { headers: { "content-type": "application/pdf" } })));
    const result = await apiRequest<{ bytes: ArrayBuffer; contentType: string }>("/document", {}, "binary");
    expect(new Uint8Array(result.bytes)).toEqual(bytes);
    expect(result.contentType).toBe("application/pdf");
  });
  it("returns JSON responses", async () => {
    server.use(http.get(`${API_URL}/health`, () => HttpResponse.json({ status: "ok" })));
    await expect(apiRequest<{ status: string }>("/health")).resolves.toEqual({ status: "ok" });
  });

  it("returns undefined for empty responses", async () => {
    server.use(http.delete(`${API_URL}/empty`, () => new HttpResponse(null, { status: 204 })));
    await expect(apiRequest<void>("/empty", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("normalizes backend field validation errors", async () => {
    server.use(http.post(`${API_URL}/cases`, () => HttpResponse.json({
      detail: [{ loc: ["body", "platform"], msg: "Field required" }],
    }, { status: 422 })));

    const error = await apiRequest("/cases", { method: "POST" }).catch((cause) => cause);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      message: "Please check the highlighted fields.",
      fieldErrors: { platform: ["Field required"] },
    });
  });

  it("normalizes network failures without leaking their cause", async () => {
    server.use(http.get(`${API_URL}/health`, () => HttpResponse.error()));
    await expect(apiRequest("/health")).rejects.toMatchObject({
      status: 503,
      message: "Unable to connect to the service.",
    });
  });

  it("times out slow backend requests", async () => {
    process.env.ADABA_API_TIMEOUT_MS = "10";
    server.use(http.get(`${API_URL}/slow`, async () => {
      await delay(100);
      return HttpResponse.json({ status: "late" });
    }));

    await expect(apiRequest("/slow")).rejects.toMatchObject({
      status: 504,
      message: "The service took too long to respond.",
    });
  });

  it("allows a bounded longer timeout for AI requests while preserving the default", async () => {
    process.env.ADABA_API_TIMEOUT_MS = "5";
    server.use(http.get(`${API_URL}/ai`, async () => {
      await delay(25);
      return HttpResponse.json({ status: "ready" });
    }));
    await expect(apiRequest("/ai", { timeoutMs: 200 })).resolves.toEqual({ status: "ready" });
  });

  it("preserves caller cancellation as an AbortError", async () => {
    const controller = new AbortController();
    server.use(http.get(`${API_URL}/cancelled`, async () => {
      await delay(100);
      return HttpResponse.json({ status: "late" });
    }));

    const request = apiRequest("/cancelled", { signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
  });
});
