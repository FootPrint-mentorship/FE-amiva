/**
 * PII scrubbing shared by every Sentry init (client, server, edge) — the
 * NDPA/POPIA posture mirrored from the backend's app/core/sentry.py: message
 * text carriers are scrubbed so phone numbers / WhatsApp JIDs and email
 * addresses never leave the browser or server in an event.
 */

// Phone numbers / WhatsApp ids are long digit runs, bare or as JIDs
// (digits@lid / digits@c.us). ULIDs and UUIDs mix in letters and survive.
const JID_RE = /\+?\d{9,15}(@(?:lid|c\.us|s\.whatsapp\.net|g\.us))?/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

// Single-use secrets that ride in query strings: WhatsApp link + password
// reset tokens, OAuth codes/state. Breadcrumbs and request.url carry them.
const SECRET_PARAM_RE = /([?&](?:token|code|state)=)[^&#\s]+/gi;

export function scrubText(value: string): string {
  return value
    .replace(SECRET_PARAM_RE, "$1[redacted]")
    .replace(EMAIL_RE, "[email]")
    .replace(JID_RE, "[number]");
}

function scrubAny(value: unknown): unknown {
  if (typeof value === "string") return scrubText(value);
  if (Array.isArray(value)) return value.map(scrubAny);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = scrubAny(v);
    }
    return out;
  }
  return value;
}

/**
 * What the SDK may collect on its own, before the scrubbers above run.
 * Sentry 11 replaced `sendDefaultPii` with `dataCollection`, and leaving it
 * unset now collects cookies, request bodies and user info by default. This
 * is the restrictive baseline that matches the old `sendDefaultPii: false`
 * (taken from Sentry's 10 to 11 migration guide). Do not loosen it without a
 * privacy review.
 */
const HEADER_DENY = ["forwarded", "-ip", "remote-", "via", "-user"];
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { deny: HEADER_DENY },
    response: { deny: HEADER_DENY },
  },
  httpBodies: [],
  urlQueryParams: { deny: HEADER_DENY },
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
};

/* Sentry's event/breadcrumb types vary per runtime bundle; the scrubbers only
 * touch well-known string carriers, so they take and return plain shapes. */

export function scrubEvent<E>(event: E): E {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e = event as any;
  if (e.message) e.message = scrubText(e.message);
  if (e.logentry) e.logentry = scrubAny(e.logentry);
  if (e.breadcrumbs) e.breadcrumbs = scrubAny(e.breadcrumbs);
  if (e.extra) e.extra = scrubAny(e.extra);
  for (const exc of e.exception?.values ?? []) {
    if (exc.value) exc.value = scrubText(exc.value);
  }
  if (e.request) {
    if (typeof e.request.url === "string") e.request.url = scrubText(e.request.url);
    delete e.request.data;
    delete e.request.cookies;
    delete e.request.query_string;
    e.request.headers = {};
  }
  delete e.user;
  return event;
}

export function scrubBreadcrumb<B>(crumb: B): B {
  return scrubAny(crumb) as B;
}
