// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const mocks=vi.hoisted(()=>({ request:vi.fn() }));
vi.mock("@/features/workspace/client",()=>({workspaceRequest:mocks.request}));
import { WorkspaceNotificationsSection } from "./notifications-section";
const data={items:[{id:"a".repeat(64),category:"cases",title:"Case A-TEST updated",detail:"Lawyer assigned",href:"/survivor/cases/example",at:"2026-10-23T10:00:00Z",read:false}],unread_count:1,window_limit:100};
beforeEach(()=>{vi.resetAllMocks();mocks.request.mockResolvedValue(data);});afterEach(cleanup);
function mount(){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><WorkspaceNotificationsSection dashboard="survivor" initialData={data} initialError={null}/></QueryClientProvider>);}
it("updates read status and the shared cache from the server result",async()=>{
 mount(); await screen.findByRole("button",{name:"Mark all as read"});
 mocks.request.mockImplementation(async(path:string)=>path.includes('/read')?{...data,items:[{...data.items[0],read:true}],unread_count:0}:data);
 await userEvent.click(screen.getByRole("button",{name:"Mark all as read"}));
 await waitFor(()=>expect(screen.getByText("0 unread in your latest 100 updates")).toBeInTheDocument());
 expect(mocks.request).toHaveBeenCalledWith("notifications/read?dashboard=survivor",expect.objectContaining({method:"POST",body:JSON.stringify({all:true})}));
 await userEvent.click(screen.getByLabelText("Unread only"));expect(screen.getByText("You have no unread updates.")).toBeInTheDocument();
});
it("keeps the item unread when persisting read status fails",async()=>{
 mount(); await screen.findByRole("button",{name:"Mark all as read"});
 mocks.request.mockRejectedValueOnce(new Error("Could not save. Retry."));
 await userEvent.click(screen.getByRole("button",{name:"Mark as read"}));
 expect(await screen.findByRole("status")).toHaveTextContent("Could not save. Retry.");
 expect(screen.getByText("1 unread in your latest 100 updates")).toBeInTheDocument();
});

it.each([
 ["/survivor/cases/example", "/survivor/cases/example?tab=messages"],
 ["/legal/cases?case=example", "/legal/cases?case=example&tab=messages"],
])("opens message notifications directly in Messages: %s", (href, expected) => {
 const messages = {...data, items: [{...data.items[0], category: "messages", title: "New message", href}]};
 mocks.request.mockResolvedValue(messages);
 render(<QueryClientProvider client={new QueryClient()}><WorkspaceNotificationsSection dashboard="survivor" initialData={messages} initialError={null}/></QueryClientProvider>);
 expect(screen.getByRole("link", {name: "New message from your legal advisor"})).toHaveAttribute("href", expected);
});

it("leads with the action and keeps case context secondary", () => {
 mount();
 expect(screen.getByRole("link", {name: "Lawyer assigned"})).toBeInTheDocument();
 expect(screen.getByText("Case A-TEST")).toBeInTheDocument();
 expect(screen.queryByText("Case A-TEST updated")).not.toBeInTheDocument();
});
