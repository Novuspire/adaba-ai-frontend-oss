import { ApiError, type ApiFieldErrors } from "@/lib/api/client";

type ErrorResponse = {
  message?: string;
  status?: number;
  fieldErrors?: ApiFieldErrors;
};

export async function browserApiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");

  if (typeof init.body === "string" && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(path, { ...init, headers });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError("Unable to connect to the service.", 503);
  }

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const body = isJson
    ? await response.json().catch(() => undefined)
    : await response.text().catch(() => undefined);

  if (!response.ok) {
    const error = (body ?? {}) as ErrorResponse;
    throw new ApiError(
      error.message ?? "The request could not be completed.",
      error.status ?? response.status,
      error.fieldErrors,
    );
  }

  if (response.status === 204 || body === "") return undefined as T;
  return body as T;
}
