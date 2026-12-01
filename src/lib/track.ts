// Event names match the reference funnel's PostHog dictionary so existing dashboards keep working.
export const EVENTS = {
  PAGE_TRANSITION: 'page_transition',
  REDIRECT: 'redirect',
  CTA_CLICKED: 'cta_clicked',
  VSL_STARTED: 'vsl_started',
  VSL_PROGRESS: 'vsl_progress',
  VSL_COMPLETED: 'vsl_completed',
  CONTENT_UNLOCKED: 'content_unlocked',
  FORM_SHOWN: 'form_shown',
  FORM_STARTED: 'form_started',
  FORM_SUBMITTED: 'form_submitted',
  FORM_SUCCESS: 'form_success',
  FORM_ERROR: 'form_error',
  CONFIRM_SHOWN: 'confirm_shown',
  CONFIRM_AGREED: 'confirm_agreed',
  CONFIRM_CONTINUE: 'confirm_continue',
  ERROR: 'error',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];
type Props = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const fired = new Set<string>();

export function track(event: EventName, props: Props = {}) {
  const payload = { event, ...props, ts: Date.now(), path: location.pathname };
  (window.dataLayer ??= []).push(payload);
  if (import.meta.env.DEV) console.debug('[track]', payload);
}

export function trackOnce(key: string, event: EventName, props?: Props) {
  if (fired.has(key)) return;
  fired.add(key);
  track(event, props);
}
