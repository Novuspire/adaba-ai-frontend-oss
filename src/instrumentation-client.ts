import * as Sentry from "@sentry/nextjs";

import {
  SENTRY_DATA_COLLECTION,
  sanitizeSentryEvent,
} from "@/lib/monitoring/sentry-privacy";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  dataCollection: SENTRY_DATA_COLLECTION,
  beforeBreadcrumb: () => null,
  beforeSend: sanitizeSentryEvent,
  enableLogs: false,
  tracesSampleRate: 0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  maxValueLength: 250,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
