import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(()=>({request:vi.fn(),access:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/auth/dal",()=>({authenticatedRequest:mocks.request}));
vi.mock("@/features/preparation/server",()=>({requireDocumentAccess:mocks.access}));
import { GET, PUT } from "@/app/api/cases/[caseId]/survivor-intake/route";
import { GET as reviewGET } from "@/app/api/review/cases/[caseId]/survivor-intake/route";
import { ApiError } from "@/lib/api/client";
import { emptyIntake } from "./schema";
const caseId="a0000000-0000-4000-8000-000000000001",context={params:Promise.resolve({caseId})};
beforeEach(()=>{vi.resetAllMocks();mocks.request.mockResolvedValue({intake:emptyIntake(),version:0,can_edit:true,safety_review_requested:false});});
it("returns private responses and requires reviewer dashboard access",async()=>{
 expect((await GET(new Request("https://intake.example.test/api/cases"),context)).headers.get("cache-control")).toBe("private, no-store");
 mocks.access.mockRejectedValue(new ApiError("Forbidden",403));mocks.request.mockClear();
 expect((await reviewGET(new Request("https://intake.example.test/api/review"),context)).status).toBe(403);expect(mocks.request).not.toHaveBeenCalled();
});
it("rejects cross-origin and identity-injected writes before contacting the backend",async()=>{
 const req=(origin:string,payload:unknown)=>new Request("https://intake.example.test/api/cases",{method:"PUT",headers:{origin,"content-type":"application/json"},body:JSON.stringify(payload)});
 expect((await PUT(req("https://other.example",{}),context)).status).toBe(403);
 expect((await PUT(req("https://intake.example.test",{expected_version:0,intake:{safe_to_contact:"no",user_id:caseId}}),context)).status).toBe(422);
 expect(mocks.request).not.toHaveBeenCalled();
 expect((await PUT(req("https://intake.example.test",{expected_version:0,intake:{safe_to_contact:"no"}}),context)).status).toBe(200);
 expect(JSON.parse(mocks.request.mock.calls[0][1].body)).toMatchObject({expected_version:0,intake:{safe_to_contact:"no",immediate_concern:"not_asked"}});
});
