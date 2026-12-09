// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn(), read: vi.fn() }));
vi.mock("@/features/case-messaging/api", () => ({ fetchCaseThread: mocks.fetch, sendCaseMessage: mocks.send, markCaseRead: mocks.read }));
import { UnreadMessageCount } from "./unread-message-count";
import { CaseConversation } from "./case-conversation";
const thread = { unread_count: 0, assignment_token: "assignment-a", conversation_id: null, messages: [], has_more: false, can_send: true, reason: null };
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><CaseConversation caseId="case" viewerId="viewer" initialThread={thread} /></QueryClientProvider>);
  return client;
}
beforeEach(() => {
  vi.resetAllMocks(); mocks.fetch.mockResolvedValue(thread); mocks.read.mockResolvedValue({ read: true });
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("case conversation composer", () => {
  it("identifies the survivor by alias in the lawyer conversation", () => {
    render(<QueryClientProvider client={new QueryClient()}><CaseConversation caseId="case" viewerId="lawyer" initialThread={{...thread, survivor_label:"Bluebird"}} /></QueryClientProvider>);
    expect(screen.getByText("Bluebird")).toBeInTheDocument();
    expect(screen.getByText(/Survivor \(alias\)/)).toBeInTheDocument();
  });
  it("refreshes older message pages after the survivor changes alias", async () => {
    const user=userEvent.setup(), client=new QueryClient({defaultOptions:{queries:{staleTime:Infinity}}});
    const latest={id:"latest",text:"Latest fictional message",at:"2026-11-02T10:00:00Z",from_me:false,sender_label:"Old alias",is_unread:false,delivery_status:"sent" as const};
    const current={...thread,conversation_id:"fictional-thread",survivor_label:"Old alias",has_more:true,messages:[latest]};
    mocks.fetch.mockResolvedValue({...current,has_more:false,messages:[{...latest,id:"earlier",text:"Earlier fictional message"}]});
    render(<QueryClientProvider client={client}><CaseConversation caseId="case" viewerId="lawyer" initialThread={current}/></QueryClientProvider>);
    await user.click(screen.getByRole("button",{name:"Load earlier messages"}));
    await screen.findByText("Earlier fictional message");
    await act(async()=>{client.setQueryData(["case-communication","case","lawyer"],{...current,survivor_label:"New alias",messages:[{...latest,sender_label:"New alias"}]});});
    await waitFor(()=>expect(screen.queryByText("Earlier fictional message")).not.toBeInTheDocument());
    expect(screen.queryByText("Old alias")).not.toBeInTheDocument();
    expect(screen.getByRole("button",{name:"Load earlier messages"})).toBeInTheDocument();
    client.clear();
  });
  it("shows an incoming unread message and clears it after the read receipt", async () => {
    let reveal: (() => void) | undefined;
    vi.stubGlobal("IntersectionObserver", class {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) { this.callback = callback; reveal = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
      observe() {} disconnect() {}
    });
    const unread = { ...thread, unread_count: 1, conversation_id: "fictional-thread", messages: [{ id: "fictional-message", text: "Fictional lawyer question", at: "2026-11-02T10:00:00Z", from_me: false, sender_label: "Assigned lawyer", is_unread: true, delivery_status: "sent" as const }] };
    const read = { ...unread, unread_count: 0, messages: [{ ...unread.messages[0], is_unread: false }] };
    mocks.fetch.mockResolvedValue(read);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    render(<QueryClientProvider client={client}><CaseConversation caseId="case" viewerId="survivor" initialThread={unread} /><UnreadMessageCount caseId="case" viewerId="survivor" /></QueryClientProvider>);
    expect(screen.getByText("Unread")).toBeInTheDocument();
    expect(screen.getByLabelText("1 unread messages")).toBeInTheDocument();
    await act(async () => { reveal?.(); });
    await waitFor(() => expect(mocks.read).toHaveBeenCalledWith("case", "fictional-message"));
    await waitFor(() => expect(screen.queryByText("Unread")).not.toBeInTheDocument());
    expect(screen.queryByLabelText("1 unread messages")).not.toBeInTheDocument();
    client.clear();
  });
  it("keeps a failed draft and reuses its retry ID", async () => {
    mocks.send.mockRejectedValueOnce(new Error("Temporary connection failure")).mockResolvedValueOnce({});
    const user = userEvent.setup(); const client = setup();
    await user.type(screen.getByLabelText("Message"), "Fictional reply");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Temporary connection failure");
    expect(screen.getByLabelText("Message")).toHaveValue("Fictional reply");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(screen.getByLabelText("Message")).toHaveValue(""));
    expect(mocks.send.mock.calls[0][1].request_id).toBe(mocks.send.mock.calls[1][1].request_id);
    expect(mocks.send.mock.calls[0][1].assignment_token).toBe("assignment-a");
    client.clear();
  });
  it("blocks a draft when its assignment changes", async () => {
    const user = userEvent.setup(); const client = setup();
    await user.type(screen.getByLabelText("Message"), "Draft for the original lawyer");
    await act(async () => { client.setQueryData(["case-communication", "case", "viewer"], { ...thread, assignment_token: "assignment-b" }); });
    expect(await screen.findByRole("alert")).toHaveTextContent("assigned lawyer changed");
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByLabelText("Message")).toHaveValue("Draft for the original lawyer");
    expect(mocks.send).not.toHaveBeenCalled();
    client.clear();
  });
});
