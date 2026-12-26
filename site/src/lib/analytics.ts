// Google Analytics helpers. GA is enabled only when NEXT_PUBLIC_GA_MEASUREMENT_ID
// is set at build time (Next.js inlines NEXT_PUBLIC_* vars into the static bundle).

const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

const MAX_WAIT_MS = 10_000;
const POLL_INTERVAL_MS = 100;

type Gtag = (command: "event", name: string, params?: Record<string, unknown>) => void;

declare global {
  interface Window {
    gtag?: Gtag;
  }
}

/** Returns the GA Measurement ID, or undefined if unset or malformed. */
export function getGaId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return id && GA_ID_PATTERN.test(id) ? id : undefined;
}

/**
 * Sends a GA4 event. No-op when GA is not configured. If gtag hasn't been
 * initialized yet (e.g. events fired on mount, before the afterInteractive GA
 * script runs), waits for it rather than dropping the event.
 */
export function trackEvent(name: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined" || !getGaId()) return;

  let waited = 0;
  const send = () => {
    if (window.gtag) {
      window.gtag("event", name, params);
    } else if (waited < MAX_WAIT_MS) {
      waited += POLL_INTERVAL_MS;
      setTimeout(send, POLL_INTERVAL_MS);
    }
  };
  send();
}
