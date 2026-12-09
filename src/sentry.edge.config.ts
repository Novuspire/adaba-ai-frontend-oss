import * as Sentry from "@sentry/nextjs";

import {
  SENTRY_DATA_COLLECTION,
  sanitizeSentryEvent,
} from "@/lib/monitoring/sentry-privacy";

const dsn = process.env.SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  dataCollection: SENTRY_DATA_COLLECTION,
  beforeBreadcrumb: () => null,
  beforeSend: sanitizeSentryEvent,
  enableLogs: false,
  tracesSampleRate: 0,
  maxValueLength: 250,
});
