# Amiva Web

The web app for **Amiva**, a reminder service that lives in WhatsApp. One Next.js app holds both the public marketing site (`/`, `/terms`, `/privacy-policy`) and the signed-in dashboard (`/app/*`). It talks to the backend (`../BE-amiva`) through the REST API only and holds no secrets.

**Status (8 Dec 2026):** live at [tryamiva.com](https://tryamiva.com) on Netlify, deploys from `main` · Next.js 16, React 19, TypeScript strict, Tailwind v4, next-intl · 174 unit tests · web languages en, fr, it, es, pt, tr (signup, onboarding and link pages; the dashboard itself is English).

## Documents

| Read this | For |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Standing rules, code layout, testing, current state and open items |
| [`AMIVA-FRONTEND-SPEC.md`](./AMIVA-FRONTEND-SPEC.md) | Design tokens and per-screen specs |
| [`docs/SESSION-LOG.md`](./docs/SESSION-LOG.md) | Dated history of every change batch |
| `../docs/Amiva PRD v2.0.docx` | Product: positioning, users, numbers, roadmap |
| `../docs/Amiva Technical Scope & Cost Analysis v2.0.docx` | Architecture, hosting, cost, security |
| `../BE-amiva/openapi.yaml` | The API contract; the typed client is generated from it |

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, expects the backend on http://localhost:8000
```

Start the backend first with `docker compose up` in `../BE-amiva`. Local test login: `ui.test@example.com` (password in `../BE-amiva/AGENTS.md`).

```bash
npx tsc --noEmit       # type-check
npm run lint           # eslint
npm test               # vitest, 174 tests
npm run build          # production build
npm run gen:api        # regenerate src/lib/api/schema.d.ts after the backend contract changes
node scripts/make-og.mjs   # re-render public/og.png after changing the headline (scripts/og-template.html)
```

## Environment (Netlify, baked at build time)

| Variable | What |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend API base, `https://api.tryamiva.com/api/v1` in production |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in client id |
| `NEXT_PUBLIC_WA_BOT_NUMBER` | The WhatsApp number in `wa.me` links |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Umami analytics site id; unset means no analytics |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | Error reporting and source-map upload |

`NEXT_PUBLIC_*` values are compiled into the bundle. After changing one, redeploy with a cleared cache.

## Security posture

Reviewed against the OWASP Top 10 on 2 Nov 2026. In place: security headers on every route (frame denial, nosniff, referrer policy, permissions policy, HSTS), OAuth `state` on Google sign-in, Sentry scrubbing of emails, phone numbers and secret query parameters, access token in memory with a rotating refresh token. `npm audit` reports no known vulnerabilities as of 8 Dec 2026. Open items (a Content-Security-Policy, httpOnly-cookie sessions) are listed in AGENTS.md → Current state.

## Search indexing

`src/app/robots.ts` and `src/app/sitemap.ts` generate `/robots.txt` and `/sitemap.xml`. Only the three marketing pages are meant to be indexed, and each sets its own canonical. The auth funnel, onboarding and `/app` send `noindex`; of those only `/app/` is also disallowed in `robots.txt`, because Google has to be able to fetch a page to read its `noindex`. See AGENTS.md → Current state for the Search Console notes of 8 Dec 2026.
