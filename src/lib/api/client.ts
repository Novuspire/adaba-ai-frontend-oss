const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

function getRequestTimeoutMs() {
  const configured = Number(process.env.ADABA_API_TIMEOUT_MS);
  return Number.isFinite(configured) && configured > 0
    ? configured
    : DEFAULT_REQUEST_TIMEOUT_MS;
}

type ApiErrorBody = {
  detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>;
  message?: string;
};

export type ApiFieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors?: ApiFieldErrors,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getApiBaseUrl() {
  return (process.env.ADABA_API_URL ?? DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

function getErrorDetails(status: number, body: unknown) {
  const fieldErrors: ApiFieldErrors = {};

  if (body && typeof body === "object") {
    const errorBody = body as ApiErrorBody;

    if (typeof errorBody.detail === "string") {
      return { message: errorBody.detail, fieldErrors: undefined };
    }

    if (Array.isArray(errorBody.detail)) {
      for (const item of errorBody.detail) {
        if (typeof item.msg !== "string") continue;
        const field = item.loc?.at(-1);
        const key = typeof field === "string" ? field : "form";
        fieldErrors[key] = [...(fieldErrors[key] ?? []), item.msg];
      }

      if (Object.keys(fieldErrors).length) {
        return {
          message: "Please check the highlighted fields.",
          fieldErrors,
        };
      }
    }

    if (typeof errorBody.message === "string") {
      return { message: errorBody.message, fieldErrors: undefined };
    }
  }

  if (status === 401) return { message: "Authentication is required." };
  if (status === 403) return { message: "You do not have permission to do that." };
  if (status === 404) return { message: "The requested item could not be found." };
  if (status === 409) return { message: "That change conflicts with the current data." };
  if (status === 413) return { message: "The uploaded file is too large." };
  if (status === 429) return { message: "Too many attempts. Please wait and try again." };
  if (status >= 500) return { message: "The service is temporarily unavailable." };

  return { message: "The request could not be completed." };
}

async function readResponseBody(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => undefined);
  }

  return response.text().catch(() => undefined);
}

export type ApiRequestInit = RequestInit & { timeoutMs?: number };

export async function apiRequest<T>(
  path: string,
  init: ApiRequestInit = {},
  responseType: "json" | "binary" = "json",
): Promise<T> {
  if (!path.startsWith("/")) {
    throw new ApiError("The API request path is invalid.", 500);
  }

  const headers = new Headers(init.headers);

  if (init.body && !headers.has("content-type") && typeof init.body === "string") {
    headers.set("content-type", "application/json");
  }

  headers.set("accept", "application/json");

  const { timeoutMs, ...fetchInit } = init;
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs ?? getRequestTimeoutMs());
  const abortRequest = () => controller.abort();

  if (init.signal) {
    if (init.signal.aborted) controller.abort();
    else init.signal.addEventListener("abort", abortRequest, { once: true });
  }

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...fetchInit,
      headers,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      if (!timedOut) throw error;
      throw new ApiError("The service took too long to respond.", 504);
    }

    throw new ApiError("Unable to connect to the service.", 503);
  } finally {
    clearTimeout(timeout);
    init.signal?.removeEventListener("abort", abortRequest);
  }

  if (response.ok && responseType === "binary") {
    return { bytes: await response.arrayBuffer(), contentType: response.headers.get("content-type") } as T;
  }
  const body = await readResponseBody(response);

  if (!response.ok) {
    const details = getErrorDetails(response.status, body);
    throw new ApiError(details.message, response.status, details.fieldErrors);
  }

  if (response.status === 204 || body === "") return undefined as T;
  return body as T;
}
