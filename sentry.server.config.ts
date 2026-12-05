import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://6b15eeba595cc4e49e27070060bd234d@o4510866637258752.ingest.de.sentry.io/4510866638766160",

  // Capture 100% in dev, 10% in production
  // Adjust based on your traffic volume
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

  // Enable logs to be sent to Sentry
  enableLogs: true,
  // Server-side RPC URLs carry the dRPC key (see lib/rpc.ts): keep it out of
  // traced fetch spans and error breadcrumbs.
  beforeSend: scrubRpcKey,
  beforeSendTransaction: scrubRpcKey,
});

function scrubRpcKey<T>(event: T): T {
  return JSON.parse(
    JSON.stringify(event).replace(/(lb\.drpc\.live\/[a-z0-9-]+\/)[\w-]+/gi, "$1[key]"),
  ) as T;
}
