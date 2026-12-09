// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PendingReportTasks } from "./pending-report-tasks";
const request=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/api/browser",()=>({browserApiRequest:request}));
afterEach(cleanup);
const task={id:"sample:timeline",case_id:"a1000000-0000-4000-8000-000000000026",case_no:"SAMPLE",kind:"timeline",label:"Review your timeline",deferred_at:"2026-11-05T12:00:00Z",case_status:"draft"};
function mount(props={}){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><PendingReportTasks {...props}/></QueryClientProvider>);}
it("links directly to the deferred timeline and labels it pending",async()=>{request.mockResolvedValue([task]);mount();expect(await screen.findByText("Pending")).toBeInTheDocument();expect(screen.getByRole("button",{name:"Review timeline"})).toHaveAttribute("href",`/survivor/cases/${task.case_id}?tab=timeline`);});
it("resumes inside the case without reloading unsaved work",async()=>{request.mockResolvedValue([task]);const onResume=vi.fn();mount({caseId:task.case_id,onResume});await userEvent.click(await screen.findByRole("button",{name:"Review timeline"}));expect(onResume).toHaveBeenCalledOnce();});
it("does not present a failed request as no pending tasks",async()=>{request.mockRejectedValue(new Error("Offline"));mount();expect(await screen.findByText("Saved tasks couldn’t be loaded.")).toBeInTheDocument();expect(screen.getByRole("button",{name:"Retry"})).toBeInTheDocument();});
