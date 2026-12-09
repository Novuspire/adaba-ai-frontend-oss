import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError, type ApiFieldErrors } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth/session";

export function apiRouteSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

function zodFieldErrors(error: ZodError): ApiFieldErrors {
  const result: ApiFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path.at(-1);
    const key = typeof field === "string" ? field : "form";
    result[key] = [...(result[key] ?? []), issue.message];
  }

  return result;
}

export async function apiRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: "Please check the highlighted fields.",
        status: 422,
        fieldErrors: zodFieldErrors(error),
      },
      { status: 422 },
    );
  }

  if (error instanceof ApiError) {
    if (error.status === 401) await clearAuthSession();

    return NextResponse.json(
      {
        message: error.message,
        status: error.status,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      },
      { status: error.status },
    );
  }

  return NextResponse.json(
    { message: "The request could not be completed.", status: 500 },
    { status: 500 },
  );
}

export async function withApiRoute(
  operation: () => Promise<NextResponse>,
) {
  try {
    return await operation();
  } catch (error) {
    return apiRouteError(error);
  }
}
