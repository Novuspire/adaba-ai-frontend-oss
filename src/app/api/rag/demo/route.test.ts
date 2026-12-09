import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: vi.fn(), clear: vi.fn(), retrieve: vi.fn(), list: vi.fn(), upload: vi.fn(), remove: vi.fn(), status: vi.fn(), sync: vi.fn(),
}));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
vi.mock("@/lib/rag/bedrock-demo", () => ({
  retrieveDemoPassages: mocks.retrieve, listDemoDocuments: mocks.list, uploadDemoDocument: mocks.upload,
  deleteDemoDocument: mocks.remove, getDemoSyncStatus: mocks.status, syncDemoDocuments: mocks.sync,
}));

import { POST } from "./route";

function request(origin = "http://localhost:3000", body: unknown = { query: "Lantern code?" }, url = "http://localhost:3000/api/rag/demo") {
  return new Request(url, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
}

describe("owner-only Adaba RAG demo", () => {
  beforeEach(() => {
    vi.stubEnv("ADABA_LEGACY_RAG_DEMO_ENABLED", "true");
    vi.stubEnv("ADABA_RAG_DEMO_USER_ID", "pilot");
    vi.stubEnv("CFA_SANDBOX_API_KEY", "test-key");
    mocks.user.mockResolvedValue({ id: "pilot" });
    mocks.retrieve.mockResolvedValue({ passages: [] });
    mocks.list.mockResolvedValue({ documents: [] });
    for (const mock of [mocks.retrieve, mocks.list, mocks.upload, mocks.remove, mocks.status, mocks.sync]) mock.mockClear();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("remains disabled until explicitly enabled", async () => {
    vi.stubEnv("ADABA_LEGACY_RAG_DEMO_ENABLED", "false");
    expect((await POST(request())).status).toBe(404);
    expect(mocks.retrieve).not.toHaveBeenCalled();
  });
  it("does not reactivate from the previous deployment's enabled flag", async () => {
    vi.stubEnv("ADABA_RAG_DEMO_ENABLED", "true");
    vi.stubEnv("ADABA_LEGACY_RAG_DEMO_ENABLED", "");
    expect((await POST(request(undefined, { action: "upload", filename: "sample.txt", content: "YQ==" }))).status).toBe(404);
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.retrieve).not.toHaveBeenCalled();
  });
  it("supports the hosted domain for the owner without exposing documents to anonymous users", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const hosted = "https://intake.example.test";
    expect((await POST(request(hosted, { action: "list" }, `${hosted}/api/rag/demo`))).status).toBe(200);
    mocks.user.mockResolvedValueOnce(null);
    expect((await POST(request(hosted, { action: "list" }, `${hosted}/api/rag/demo`))).status).toBe(401);
    expect(mocks.list).toHaveBeenCalledOnce();
  });
  it("accepts the configured public origin when Next receives an internal HTTP URL", async () => {
    vi.stubEnv("ADABA_FRONTEND_ORIGIN", "https://intake.example.test");
    expect((await POST(request("https://intake.example.test", { action: "list" }))).status).toBe(200);
    expect((await POST(request("https://other.example", { action: "list" }))).status).toBe(403);
    expect(mocks.list).toHaveBeenCalledOnce();
  });
  it("rejects cross-origin requests", async () => {
    expect((await POST(request("https://other.example"))).status).toBe(403);
    expect(mocks.retrieve).not.toHaveBeenCalled();
  });
  it("requires the selected developer account", async () => {
    mocks.user.mockResolvedValue({ id: "someone-else" });
    expect((await POST(request())).status).toBe(403);
    expect(mocks.retrieve).not.toHaveBeenCalled();
  });
  it("rejects unsupported uploads, invalid job IDs, and deletion outside demo prefixes", async () => {
    expect((await POST(request(undefined, { action: "upload", filename: "run.exe", content: "YQ==" }))).status).toBe(422);
    expect((await POST(request(undefined, { action: "status", jobId: "../another-resource" }))).status).toBe(422);
    expect((await POST(request(undefined, { action: "delete", key: "private/case.txt" }))).status).toBe(422);
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.status).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("rejects malformed JSON and arbitrary model IDs", async () => {
    const invalid = new Request("http://localhost:3000/api/rag/demo", { method: "POST", headers: { origin: "http://localhost:3000" }, body: "not json" });
    expect((await POST(invalid)).status).toBe(400);
    expect((await POST(request(undefined, { query: "Lantern?", models: ["other"] }))).status).toBe(422);
    expect(mocks.retrieve).not.toHaveBeenCalled();
  });
  it("uses one Adaba retrieval and sends its same passages to two Code for Africa models", async () => {
    mocks.retrieve.mockResolvedValue({ passages: [{ text: "A fictional source.", source_uri: "s3://example/test-fixtures/source.txt", source_name: "source.txt", is_test_fixture: true }] });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "First [1]." } }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "Second [1]." } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request(undefined, { query: "Lantern code?", models: ["bedrock-amazon-nova-lite-v1-0", "bedrock-amazon-nova-pro-v1-0"] }));
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(mocks.retrieve).toHaveBeenCalledOnce();
    expect(result.answers).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const first = JSON.parse(fetchMock.mock.calls[0][1].body).messages[1].content;
    const second = JSON.parse(fetchMock.mock.calls[1][1].body).messages[1].content;
    expect(first).toBe(second);
    expect(first).toContain("Fictional test source");
    expect(first).not.toContain("s3://example");
    expect(first).not.toContain("source.txt");
  });
  it("does not call Code for Africa when Adaba retrieval finds no passage", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request());
    expect((await response.json()).answers).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
