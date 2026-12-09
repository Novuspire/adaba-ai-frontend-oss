import type { Event } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { sanitizeSentryEvent } from "@/lib/monitoring/sentry-privacy";

describe("sanitizeSentryEvent", () => {
  it("removes user, request, navigation, and diagnostic context", () => {
    const event = {
      request: { url: "/cases/private-id", cookies: { token: "secret" } },
      user: { email: "person@example.com" },
      breadcrumbs: [{ message: "Uploaded evidence.pdf" }],
      extra: { testimony: "private" },
      tags: { caseId: "private-id" },
      contexts: { custom: { message: "private" } },
      transaction: "/cases/private-id",
    } as Event;

    expect(sanitizeSentryEvent(event)).toMatchObject({
      request: undefined,
      user: undefined,
      breadcrumbs: undefined,
      extra: undefined,
      tags: undefined,
      contexts: undefined,
      transaction: undefined,
    });
  });
});
