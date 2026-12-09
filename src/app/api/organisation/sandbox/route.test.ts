import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), clear: vi.fn(), request: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: mocks.user, authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));

import { GET, POST } from "./route";
import { ApiError } from "@/lib/api/client";

function request(body: unknown = { query: "What does the Maputo Protocol say?", mode: "answer" }, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/organisation/sandbox", {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

const organization = { id: "org-user", role: "organisation", email: "staff@example.invalid" };

describe("organization sandbox boundary", () => {
  it("routes private legal filters through the scoped backend and rejects shared filters", async () => {
    mocks.user.mockResolvedValue(organization);
    vi.stubEnv("CFA_SANDBOX_API_KEY", "test-key");
    mocks.request.mockResolvedValue({ data: [] });
    const result = await POST(request({ query: "Fictional Article 7", mode: "search", library: "private", jurisdiction: "TEST", issue_type: "Harassment", source_version: "v1" }));
    expect(result.status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith("/library/references/search", expect.objectContaining({ body: JSON.stringify({ query: "Fictional Article 7", jurisdiction: "TEST", source_version: "v1", issue_type: "Harassment" }) }), { persistRefresh: true });
    expect((await POST(request({ query: "Fictional Article 7", mode: "search", library: "shared", jurisdiction: "TEST" }))).status).toBe(422);
  });
  beforeEach(() => {
    mocks.request.mockReset();
    mocks.user.mockReset();
    mocks.user.mockResolvedValue(organization);
    vi.stubEnv("CFA_SANDBOX_API_KEY", "test-key");
    vi.stubEnv("CFA_SHARED_KNOWLEDGE_BASE_ID", "test-shared-store");
    vi.stubEnv("ADABA_DASHBOARD_OWNER_USER_ID", "owner-user");
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("requires the session, organization role, and same origin before calling the gateway", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    mocks.user.mockResolvedValueOnce(null);
    expect((await POST(request())).status).toBe(401);
    mocks.user.mockResolvedValueOnce({ id: "survivor-user", role: "survivor" });
    expect((await POST(request())).status).toBe(403);
    expect((await POST(request(undefined, "https://other.example"))).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires backend authorization for the configured library before using the gateway", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    mocks.request.mockRejectedValue(new ApiError("Private library access is required.", 403));

    expect((await GET()).status).toBe(403);
    expect((await POST(request())).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts the configured public origin when Next receives an internal HTTP URL", async () => {
    vi.stubEnv("ADABA_FRONTEND_ORIGIN", "https://intake.example.test");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await POST(request({ query: "Maputo Protocol", mode: "search" }, "https://intake.example.test"))).status).toBe(200);
    expect((await POST(request({ query: "Maputo Protocol", mode: "search" }, "https://other.example"))).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("allows only the configured owner account as the cross-role exception", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    mocks.user.mockResolvedValue({ id: "owner-user", role: "survivor" });
    expect((await POST(request({ query: "Maputo Protocol", mode: "search" }))).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("does not call the gateway without its server-side key", async () => {
    vi.stubEnv("CFA_SANDBOX_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await POST(request())).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not contact the gateway when the selected library is unconfigured", async () => {
    vi.stubEnv("CFA_SHARED_KNOWLEDGE_BASE_ID", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await POST(request())).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retrieves passages before generating and returns numbered sources", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ filename: "public-law.pdf", attributes: { "x-amz-bedrock-kb-document-page-number": 3 }, content: [{ type: "text", text: "A relevant public passage." }] }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "A draft claim [1]." } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request());
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.answers).toEqual([{ model: "bedrock-amazon-nova-lite-v1-0", answer: "A draft claim [1]." }]);
    expect(result.passages[0]).toMatchObject({ filename: "public-law.pdf", page: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("test-shared-store/search");
    expect(fetchMock.mock.calls[1][0]).toContain("/v1/chat/completions");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages[1].content).toContain("[1] public-law.pdf (page 3)");
  });

  it("does not generate an answer when nothing was retrieved", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request());
    expect((await response.json()).answers).toEqual([]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("selects only a server-configured shared or private store", async () => {
    vi.stubEnv("CFA_PRIVATE_KNOWLEDGE_BASE_ID", "team-private");
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ data: [] }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request({ query: "Fictional Orchid", mode: "search", library: "private" }));
    expect(response.status).toBe(200);
    expect((await response.json()).library).toBe("private");
    expect(fetchMock.mock.calls[0][0]).toContain("team-private/search");
    expect((await POST(request({ query: "Fictional Orchid", mode: "search", library: "other-team-id" }))).status).toBe(422);
    expect((await POST(request({ query: "Fictional Orchid", mode: "search", vector_store_id: "other-team" }))).status).toBe(422);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("sends the same retrieved passages to two selected models", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ filename: "test.txt", content: [{ type: "text", text: "Fictional test passage." }] }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "First [1]." } }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "Second [1]." } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request({ query: "A fictional question?", mode: "answer", models: ["bedrock-amazon-nova-lite-v1-0", "bedrock-amazon-nova-pro-v1-0"] }));
    const result = await response.json();
    expect(result.answers).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages[1].content).toBe(JSON.parse(fetchMock.mock.calls[2][1].body).messages[1].content);
  });
});

it("withholds both model answers when the named source lacks the requested provision", async () => {
  mocks.user.mockResolvedValue(organization);
  vi.stubEnv("CFA_SANDBOX_API_KEY", "test-key");
  vi.stubEnv("CFA_SHARED_KNOWLEDGE_BASE_ID", "test-shared-store");
  const search = vi.fn(async () => Response.json({data:[
    {attributes:{source_title:"Constitution of Nigeria"},content:[{type:"text",text:"35. Every person is entitled to personal liberty."}]},
    {attributes:{source_title:"Another statute"},content:[{type:"text",text:"37. This is a substantive provision in an entirely different statute."}]},
  ]}));
  vi.stubGlobal("fetch", search);
  try {
    const res = await POST(request({query:"What does section 37 of the Constitution of Nigeria say?",mode:"answer",models:["bedrock-zai-glm-5","bedrock-amazon-nova-pro-v1-0"]}));
    const body = await res.json();
    expect(body.passages).toEqual([]);
    expect(body.answers).toHaveLength(2);
    expect(body.answers[0].answer).toContain("could not verify section 37");
    expect(search).toHaveBeenCalledTimes(2);
  } finally {vi.unstubAllEnvs();vi.unstubAllGlobals();}
});
