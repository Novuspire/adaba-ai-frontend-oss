"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DocumentList } from "@/components/rag/document-list";
import { DocumentUpload } from "@/components/rag/document-upload";
import { Textarea } from "@/components/ui/textarea";
import { browserApiRequest } from "@/lib/api/browser";
import { CFA_ANSWER_MODELS, CFA_MODEL_LABELS } from "@/lib/ai/cfa-models";

type Result = { answers: { model: string; answer: string | null; error?: string }[]; mode: "rag" | "retrieval_only"; passages: { text: string; source_uri: string; source_name?: string; is_test_fixture?: boolean }[] };


export function RagDemo({ inOrganisation = false }: { inOrganisation?: boolean }) {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [model, setModel] = useState<string>(CFA_ANSWER_MODELS[0]);
  const [comparisonModel, setComparisonModel] = useState("");
  const [modelError, setModelError] = useState("");

  useEffect(() => {
    let active = true;
    browserApiRequest<{ models: string[] }>("/api/organisation/sandbox")
      .then((response) => { if (active) { setAvailableModels(response.models); setModel((current) => response.models.includes(current) ? current : response.models[0] ?? current); setModelError(response.models.length ? "" : "No answer models are currently available."); } })
      .catch(() => { if (active) setModelError("The Code for Africa model list could not load."); });
    return () => { active = false; };
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true); setError(""); setResult(null); setAsked(query.trim());
    try {
      setResult(await browserApiRequest<Result>("/api/rag/demo", { method: "POST", body: JSON.stringify({ query: query.trim(), models: comparisonModel && comparisonModel !== model ? [model, comparisonModel] : [model] }), signal: AbortSignal.timeout(160_000) }));
    } catch (err) {
      setError(err instanceof Error && err.name === "TimeoutError" ? "This question took too long. Please try again." : err instanceof Error ? err.message : "Please try again.");
    } finally { setLoading(false); }
  }
  return (
    <div className={inOrganisation ? "bg-organisation-canvas" : "min-h-screen bg-background"}>
      {!inOrganisation ? <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <Link href="/survivor/dashboard" className="font-heading text-xl font-bold text-brand-primary">Justice Intake</Link>
          <Link href="/survivor/dashboard" className="flex items-center gap-2 text-sm text-brand-primary underline-offset-4 hover:underline"><ArrowLeft size={16} /> Dashboard</Link>
        </div>
      </header> : null}
      <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-primary-dark md:text-4xl">Adaba RAG Demo</h1>
          {inOrganisation ? <Link href="/organisation/knowledge" className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline">Code for Africa Sandbox →</Link> : null}
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section aria-labelledby="question-label">
            <form onSubmit={submit}>
              <label id="question-label" htmlFor="rag-question" className="mb-3 block font-heading text-lg font-semibold">Your question</label>
              <Textarea id="rag-question" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What would you like to know?" maxLength={2000} minLength={3} required disabled={loading} className="min-h-36 resize-y bg-card p-4 text-base leading-7" />
              <p className="mt-2 text-xs leading-5 text-muted-foreground">Your question and retrieved Adaba passages are sent to Code for Africa. Use public or fictional material only; do not enter survivor details.</p>
              <label htmlFor="rag-model" className="mt-5 mb-2 block text-sm font-medium">Answer model</label>
              <select id="rag-model" value={model} onChange={(event) => { setModel(event.target.value); if (event.target.value === comparisonModel) setComparisonModel(""); }} disabled={loading || !availableModels.length} className="w-full rounded-md border bg-background px-3 py-2 text-sm">{availableModels.map((id) => <option key={id} value={id}>{CFA_MODEL_LABELS[id as keyof typeof CFA_MODEL_LABELS] ?? id}</option>)}</select>
              <label htmlFor="rag-compare-model" className="mt-5 mb-2 block text-sm font-medium">Compare with another model (optional)</label>
              <select id="rag-compare-model" value={comparisonModel} onChange={(event) => setComparisonModel(event.target.value)} disabled={loading || !availableModels.length} className="w-full rounded-md border bg-background px-3 py-2 text-sm"><option value="">No second model</option>{availableModels.filter((id) => id !== model).map((id) => <option key={id} value={id}>{CFA_MODEL_LABELS[id as keyof typeof CFA_MODEL_LABELS] ?? id}</option>)}</select>
              <p className="mt-2 text-xs text-muted-foreground">Both models receive the same Adaba passages. A second answer uses more of the sandbox allowance.</p>
              {modelError ? <p role="status" className="mt-2 text-sm text-destructive">{modelError}</p> : null}
              <div className="mt-3 flex items-center justify-end gap-3">
                <Button type="submit" size="lg" loading={loading} loadingText="Searching…" disabled={query.trim().length < 3 || !availableModels.length}>Ask the library <ArrowUpRight size={18} /></Button>
              </div>
            </form>
            <DocumentUpload disabled={loading} />
            <DocumentList disabled={loading} />
          </section>
          <section aria-label="Library response" aria-live="polite" aria-busy={loading} className="min-w-0 rounded-xl border border-border bg-card p-6 md:p-8">
            {loading ? <p className="text-muted-foreground">Preparing response…</p> : error ? <div role="alert"><h2 className="font-heading text-xl font-semibold">We couldn’t complete this question</h2><p className="mt-3 text-sm leading-6">{error}</p></div> : result ? <>
              <h2 className="font-heading text-lg font-semibold leading-7">{asked}</h2>
              {result.answers.length ? <div className="mt-5 grid gap-4 xl:grid-cols-2">{result.answers.map((item) => <div key={item.model} className="rounded-lg bg-brand-blue-surface p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">Code for Africa · {CFA_MODEL_LABELS[item.model as keyof typeof CFA_MODEL_LABELS] ?? item.model}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-7">{item.error ?? item.answer ?? "No answer was available."}</p></div>)}</div> : <p className="mt-5 text-sm text-muted-foreground">No supporting passages were found in the Adaba library.</p>}
              <div className="mt-8 border-t border-border pt-5"><h3 className="font-heading text-sm font-semibold">Retrieved sources · {result.passages.length}</h3>
                {result.passages.map((passage, index) => <details key={`${passage.source_uri}-${index}`} className="mt-4" open={result.mode === "retrieval_only"}>
                  <summary className="cursor-pointer text-sm font-medium leading-6 text-brand-primary">[{index + 1}] {(passage.is_test_fixture || passage.source_uri.includes("/test-fixtures/")) ? "Fictional retrieval test · ADABA-TEST-001" : passage.source_name ?? "Uploaded document"}</summary>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{passage.text}</p>
                  <p className="mt-3 break-all font-mono text-xs leading-5 text-muted-foreground">{passage.source_uri}</p>
                </details>)}
              </div>
            </> : <h2 className="font-heading text-lg font-semibold text-muted-foreground">Response</h2>}
          </section>
        </div>
      </div>
    </div>
  );
}
