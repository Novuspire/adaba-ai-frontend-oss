// @vitest-environment jsdom
import { QueryClient,QueryClientProvider } from "@tanstack/react-query";
import { render,screen,cleanup,waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach,beforeEach,it,expect,vi } from "vitest";
import { ResourceManager } from "./resource-manager";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
afterEach(cleanup);
const item={id:"a1000000-0000-4000-8000-000000000026",title:"Helpful guide",description:"Practical support",kind:"article",content:"You can add to your story later.",url:"",status:"published",has_cover:false,filename:null,version:1,updated_at:"2026-11-16T12:00:00Z"};
beforeEach(()=>{request.mockReset();request.mockImplementation(async(_path,init)=>init?item:[]);});
function mount(){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><ResourceManager initial={[]} error={null}/></QueryClientProvider>);}
it("publishes staff content as multipart data",async()=>{
 mount();await userEvent.click(screen.getByRole("button",{name:"Add resource"}));await userEvent.type(screen.getByLabelText("Title"),item.title);await userEvent.type(screen.getByLabelText("Description"),item.description);await userEvent.type(screen.getByLabelText("Article"),item.content);await userEvent.click(screen.getByRole("button",{name:"Publish resource"}));
 await waitFor(()=>expect(screen.getByRole("status")).toHaveTextContent("Resource published for survivors."));
 const save=request.mock.calls.find(([,init])=>init?.method==="POST");expect(save?.[1].body).toBeInstanceOf(FormData);expect(JSON.parse(save?.[1].body.get("metadata"))).toMatchObject({status:"published",title:item.title,content:item.content});
});
it("retains the editor after a failed save",async()=>{
 mount();await userEvent.click(screen.getByRole("button",{name:"Add resource"}));await userEvent.type(screen.getByLabelText("Title"),item.title);await userEvent.type(screen.getByLabelText("Description"),item.description);request.mockRejectedValueOnce(new Error("Storage unavailable. Retry."));await userEvent.click(screen.getByRole("button",{name:"Publish resource"}));expect(await screen.findByRole("status")).toHaveTextContent("Storage unavailable");expect(screen.getByLabelText("Title")).toHaveValue(item.title);
});
