import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ request: vi.fn(), clear: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/dal", () => ({ authenticatedRequest: mocks.request }));
vi.mock("@/lib/auth/session", () => ({ clearAuthSession: mocks.clear }));
import { POST, GET } from "@/app/api/cases/[caseId]/communication/route";
import { POST as READ } from "@/app/api/cases/[caseId]/communication/read/route";
const caseId = "11111111-1111-4111-8111-111111111111";
const requestId = "22222222-2222-4222-8222-222222222222";
const context = () => ({ params: Promise.resolve({ caseId }) });
const request = (body: unknown, origin = "http://localhost:3000") => new Request(`http://localhost:3000/api/cases/${caseId}/communication`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
describe("case communication routes", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.request.mockResolvedValue({}); });
  it("blocks cross-origin requests and client-supplied recipients", async () => {
    expect((await POST(request({ content: "Question", request_id: requestId, assignment_token: "current-assignment" }, "https://other.example"), context())).status).toBe(403);
    expect((await POST(request({ content: "Question", request_id: requestId, assignment_token: "current-assignment", receiver_id: requestId }), context())).status).toBe(422);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("forwards bounded text and retry identity with refresh persistence", async () => {
    expect((await POST(request({ content: "Question", request_id: requestId, assignment_token: "current-assignment" }), context())).status).toBe(201);
    expect(mocks.request).toHaveBeenCalledWith(`/cases/${caseId}/communication`, { method: "POST", body: JSON.stringify({ content: "Question", request_id: requestId, assignment_token: "current-assignment", kind: "message" }) }, { persistRefresh: true });
    expect((await POST(request({ content: "x".repeat(4001), request_id: requestId, assignment_token: "current-assignment" }), context())).status).toBe(422);
    expect((await POST(request({ content: "   ", request_id: requestId, assignment_token: "current-assignment" }), context())).status).toBe(422);
  });
  it("validates read receipts and history cursors and disables caching", async () => {
    expect((await READ(request({ through_message_id: requestId }), context())).status).toBe(200);
    expect(mocks.request).toHaveBeenLastCalledWith(`/cases/${caseId}/communication/read`, expect.anything(), { persistRefresh: true });
    const result = await GET(new Request(`http://localhost:3000/api/cases/${caseId}/communication?before=${requestId}`), context());
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.request).toHaveBeenLastCalledWith(`/cases/${caseId}/communication?before=${requestId}`, { method: "GET" }, { persistRefresh: true });
  });
});
