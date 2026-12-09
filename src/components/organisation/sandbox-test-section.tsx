"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, BookOpenText, Search } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { browserApiRequest } from "@/lib/api/browser";
import { CFA_MODEL_LABELS } from "@/lib/ai/cfa-models";
import type { CfaLibrary } from "@/lib/ai/cfa-libraries";

type Passage = { filename: string; page: number | null; score: number | null; text: string };
type SandboxResult = {
  query: string;
  library: CfaLibrary;
  mode: "search" | "answer";
  answers: { model: string; answer: string | null; error?: string }[];
  passages: Passage[];
  spend: string | null;
  budget: string | null;
};
const MODEL_LABELS: Record<string, string> = CFA_MODEL_LABELS;

export function SandboxTestSection() {
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState<CfaLibrary>("shared");
  const [mode, setMode] = useState<"search" | "answer">("answer");
  const [result, setResult] = useState<SandboxResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [jurisdiction, setJurisdiction] = useState("");
  const [sourceVersion, setSourceVersion] = useState("");
  const [issueType, setIssueType] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState("bedrock-amazon-nova-lite-v1-0");
  const [comparisonModel, setComparisonModel] = useState("");

  useEffect(() => {
    let active = true;
    browserApiRequest<{ models: string[] }>("/api/organisation/sandbox")
      .then((response) => { if (active) setModels(response.models); })
      .catch(() => { if (active) setModels([]); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || query.trim().length < 3) return;
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const next = await browserApiRequest<SandboxResult>("/api/organisation/sandbox", {
        method: "POST",
        body: JSON.stringify({ query: query.trim(), library, mode, models: comparisonModel && comparisonModel !== model ? [model, comparisonModel] : [model],
          ...(library === "private" ? { jurisdiction, source_version: sourceVersion, issue_type: issueType } : {}) }),
        signal: AbortSignal.timeout(170_000),
      });
      setResult(next);
    } catch (cause) {
      setError(cause instanceof Error && cause.name === "TimeoutError"
        ? "The sandbox took too long to respond. Please try again."
        : cause instanceof Error ? cause.message : "The sandbox could not respond. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-primary-dark">Code for Africa Sandbox</h1>
        <div className="flex flex-wrap items-end gap-3">
          <div><label htmlFor="sandbox-library" className="mb-2 block text-sm font-medium">Library</label>
          <select id="sandbox-library" value={library} disabled={loading} onChange={(event) => {
            setLibrary(event.target.value as CfaLibrary); setResult(null); setError("");
          }} className="rounded-md border bg-background px-3 py-2 text-sm">
            <option value="shared">Shared A+ Alliance library</option><option value="private">the organization private library</option>
          </select>
          </div>
          <Link href="/organisation/knowledge-hub" className={buttonVariants({ variant: "soft-outline" })}>Manage legal sources</Link>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="sandbox-question-title" className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
          <h2 id="sandbox-question-title" className="font-heading text-lg font-semibold text-foreground">Ask a question</h2>
          <form onSubmit={submit} className="mt-5">
            <label htmlFor="sandbox-query" className="mb-2 block text-sm font-medium">Your question</label>
            <Textarea id="sandbox-query" required minLength={3} maxLength={1000} value={query} onChange={(event) => setQuery(event.target.value)} disabled={loading} placeholder="Ask about the reference material…" className="min-h-36 resize-y bg-card p-4 leading-6" />
            <p className="mt-2 text-xs leading-5 text-muted-foreground">Use public or fictional questions only. Do not enter a survivor’s story or personal details.</p>
            {library === "private" ? <details className="mt-4 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">Filter sources</summary><div className="mt-4 space-y-3"><div><label htmlFor="filter-jurisdiction" className="mb-1 block text-sm">Jurisdiction</label><Input id="filter-jurisdiction" value={jurisdiction} onChange={event => setJurisdiction(event.target.value)} maxLength={100} placeholder="All jurisdictions" /></div><div><label htmlFor="filter-version" className="mb-1 block text-sm">Version or edition</label><Input id="filter-version" value={sourceVersion} onChange={event => setSourceVersion(event.target.value)} maxLength={100} placeholder="All versions" /></div><div><label htmlFor="filter-issue" className="mb-1 block text-sm">Issue type</label><Input id="filter-issue" value={issueType} onChange={event => setIssueType(event.target.value)} maxLength={80} placeholder="All issue types" /></div></div></details> : null}
            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-medium">What would you like to test?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${mode === "answer" ? "border-brand-primary bg-brand-blue-surface" : "hover:bg-muted/50"}`}>
                  <input type="radio" name="mode" value="answer" checked={mode === "answer"} onChange={() => setMode("answer")} disabled={loading} className="mt-1 accent-brand-primary" />
                  <span><span className="block text-sm font-semibold">Answer with sources</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Retrieve passages, then draft an answer.</span></span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${mode === "search" ? "border-brand-primary bg-brand-blue-surface" : "hover:bg-muted/50"}`}>
                  <input type="radio" name="mode" value="search" checked={mode === "search"} onChange={() => setMode("search")} disabled={loading} className="mt-1 accent-brand-primary" />
                  <span><span className="block text-sm font-semibold">Search sources</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">See retrieved passages without an AI answer.</span></span>
                </label>
              </div>
            </fieldset>
            {mode === "answer" ? <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="sandbox-model" className="mb-2 block text-sm font-medium">Answer model</label>
                <select id="sandbox-model" value={model} onChange={(event) => { setModel(event.target.value); if (event.target.value === comparisonModel) setComparisonModel(""); }} disabled={loading || !models.length} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
                  {models.map((id) => <option key={id} value={id}>{MODEL_LABELS[id] ?? id}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sandbox-compare-model" className="mb-2 block text-sm font-medium">Compare with another model (optional)</label>
                <select id="sandbox-compare-model" value={comparisonModel} onChange={(event) => setComparisonModel(event.target.value)} disabled={loading || !models.length} className="w-full rounded-md border bg-background px-3 py-2 text-sm">
                  <option value="">No second model</option>
                  {models.filter((id) => id !== model).map((id) => <option key={id} value={id}>{MODEL_LABELS[id] ?? id}</option>)}
                </select>
                <p className="mt-2 text-xs text-muted-foreground">Both models receive the same passages from the selected library. A second answer uses more of the sandbox allowance.</p>
              </div>
            </div> : null}
            <Button type="submit" className="mt-6 w-full sm:w-auto" disabled={loading || query.trim().length < 3 || (mode === "answer" && !models.length)}>
              {mode === "answer" ? <ArrowUpRight aria-hidden="true" /> : <Search aria-hidden="true" />}
              {loading ? "Working…" : mode === "answer" ? "Ask the sandbox" : "Search the library"}
            </Button>
          </form>
        </section>

        <section aria-label="Sandbox result" aria-live="polite" aria-busy={loading} className="min-h-72 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
          {loading ? <p className="text-sm text-muted-foreground">Searching the {library} library…</p>
            : error ? <div role="alert"><h2 className="font-heading text-lg font-semibold">The test could not run</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{error}</p></div>
              : result ? <>
                <h2 className="font-heading text-lg font-semibold text-foreground">{result.query}</h2>
                {result.mode === "answer" ? <div className="mt-5 grid gap-4 xl:grid-cols-2">{result.answers.map((item) => <div key={item.model} className="rounded-lg bg-brand-blue-surface p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">Code for Africa · {MODEL_LABELS[item.model] ?? item.model}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-7">{item.error ?? item.answer ?? "No answer was available from these passages."}</p></div>)}</div> : null}
                {!result.passages.length ? <p className="mt-5 text-sm leading-6 text-muted-foreground">No matching passages were found. Try a different question.</p> : null}
                <div className="mt-6 border-t pt-5">
                  <h3 className="flex items-center gap-2 font-heading text-sm font-semibold"><BookOpenText aria-hidden="true" className="size-4 text-brand-primary" />Retrieved sources · {result.passages.length}</h3>
                  <div className="mt-3 space-y-3">
                    {result.passages.map((passage, index) => <details key={`${passage.filename}-${passage.page}-${index}`} className="rounded-lg border bg-card p-4" open={result.mode === "search"}>
                      <summary className="cursor-pointer text-sm font-medium leading-6 text-brand-primary">[{index + 1}] {passage.filename}{passage.page === null ? "" : ` · page ${passage.page}`}</summary>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{passage.text}</p>
                    </details>)}
                  </div>
                </div>
                {result.spend && result.budget ? <p className="mt-5 text-xs text-muted-foreground">Sandbox key spend: ${result.spend} of ${result.budget} allowance</p> : null}
              </> : <div className="flex min-h-60 flex-col items-center justify-center text-center"><BookOpenText aria-hidden="true" className="size-8 text-brand-primary/60" /><h2 className="mt-4 font-heading text-base font-semibold">Your results will appear here</h2><p className="mt-1 max-w-xs text-sm leading-6 text-muted-foreground">Ask a question to see the retrieved passages and, if selected, a draft answer.</p></div>}
        </section>
      </div>
    </div>
  );
}
