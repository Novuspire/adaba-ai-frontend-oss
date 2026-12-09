import {afterEach,beforeEach,expect,it,vi} from "vitest";
import fixture from "./fixture.test.json";
const mocks=vi.hoisted(()=>({access:vi.fn(),request:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/features/preparation/server",()=>({requireDocumentAccess:mocks.access}));
vi.mock("@/lib/auth/dal",()=>({authenticatedRequest:mocks.request}));
import {GET,POST} from "@/app/api/review/cases/[caseId]/framework-assessment/route";
import {ApiError} from "@/lib/api/client";
const caseId="a0000000-0000-4000-8000-000000000001";
const context={params:Promise.resolve({caseId})};
beforeEach(()=>{vi.resetAllMocks();mocks.access.mockResolvedValue({role:"organisation"});mocks.request.mockResolvedValue(fixture.initial);});
afterEach(()=>vi.unstubAllEnvs());
it("requires review access and private no-store responses",async()=>{
 const response=await GET(new Request("https://intake.example.test/api/review"),context);
 expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toBe("private, no-store");
 mocks.access.mockRejectedValue(new ApiError("Forbidden",403));
 expect((await GET(new Request("https://intake.example.test/api/review"),context)).status).toBe(403);
});
it("rejects cross-origin updates before forwarding findings",async()=>{
 const response=await POST(new Request("https://intake.example.test/api/review",{method:"POST",headers:{origin:"https://other.example","content-type":"application/json"},body:"{}"}),context);
 expect(response.status).toBe(403);expect(mocks.request).not.toHaveBeenCalled();
});
it("sends version and snapshot guards without accepting injected roles",async()=>{
 const body={...fixture.saved.review.findings,request_id:"a0000000-0000-4000-8000-000000000002",expected_version:0,expected_snapshot:"a".repeat(64)};
 const request=(payload:unknown)=>new Request("https://intake.example.test/api/review",{method:"POST",headers:{origin:"https://intake.example.test","content-type":"application/json"},body:JSON.stringify(payload)});
 expect((await POST(request(body),context)).status).toBe(200);
 expect(mocks.request).toHaveBeenCalledWith(`/review/cases/${caseId}/framework-assessment`,expect.objectContaining({body:JSON.stringify(body),cache:"no-store"}),{persistRefresh:true});
 expect((await POST(request({...body,role:"organisation"}),context)).status).toBe(422);
});
