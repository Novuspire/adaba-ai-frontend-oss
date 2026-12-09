export async function feedbackRequest(path: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetch(`/api/feedback${path}`, { ...init, signal: controller.signal, cache: "no-store" });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || "Feedback could not be saved. Please retry.");
    return result;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("The request took too long. Please retry; your text is still here.");
    throw error;
  } finally { clearTimeout(timer); }
}
