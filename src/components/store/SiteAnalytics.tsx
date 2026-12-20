"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Vercel Web Analytics with privacy guards:
 * - admin pages are not tracked;
 * - the customer's order `token` (and any other query string) never leaves the browser,
 *   so /order/CRY-1001?token=… is recorded as just /order/CRY-1001.
 */
function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (/^\/(ar|en)?\/?admin(\/|$)/.test(url.pathname)) return null;
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
