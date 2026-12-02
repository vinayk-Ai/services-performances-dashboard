# Service operations dashboard

The dashboard opens on the latest date in the snapshot. The alert banner highlights services to investigate, and the table puts flagged services first, then sorts by latest-day error count. The service dropdown scopes the banner, KPIs, and summary table together.

## Run locally

Requires Node.js 20.9 or newer and npm. On a fresh clone, install dependencies once with `npm ci`.

Start the entire application (dashboard and API) with one command:

```sh
npm run dev
```

Open http://localhost:3000. Run the two normalization tests with `npm test`. They use Node's native test runner and can also run before installing dependencies.

`GET /api/usage` returns cleaned `rows`, ascending `dates`, canonical `services`, and a structured `issues` log. Next.js exposes this endpoint through `src/app/api/usage/route.js`. The JSON file beside it is an internal input. The route and the server-rendered page both use the same loader, so the dashboard renders without a client-side fetch.

## Morning triage

The three KPIs are services degrading over the last seven dataset days, most errors on the latest day, and highest error rate on the latest day. The last KPI includes the request count for context.

The banner compares the latest seven calendar days with the preceding seven. It flags any service meeting either threshold:

- Request-weighted error rate rises by at least 50% and 0.25 percentage points.
- Median of the daily p95 latency readings rises by at least 25% and 50 ms.

Each comparison requires at least four usable observations per window. Error percentages use total errors divided by total requests. The dataset has one region per service. Latency comparisons use the median of the supplied daily percentiles.

The notice names each affected service, explains what got worse in plain language, and shows the two date ranges side by side. Failed requests are shown as both a count and a percentage of all requests in that period. If a window has fewer than four observations, its failed-request cell shows **Insufficient data**.

In this snapshot, `search` is flagged on both signals.

| Metric | Previous 7 days (Oct 17–23) | Latest 7 days (Oct 24–30) |
| --- | ---: | ---: |
| Failed requests (% of all requests) | 13,495 (0.84%) | 42,156 (2.70%) |
| Median daily p95 response time | 264 ms | 1,102 ms |

## Data cleanup

The input is `src/app/api/usage/service-usage.json`. The pure `normalizeUsage` function in `src/lib/normalize.js` returns 239 cleaned rows from 241 input rows and records the following:

| Finding | Handling |
| --- | --- |
| October 12 duplicate for `payments-api` | Retained one row. |
| October 19 mixed-case `Payments-API` conflicts with the canonical row | Normalized casing and kept the canonical row. The conflicting row is recorded in the audit log. |
| October 19 missing `web-gateway` record | Recorded a coverage gap. The conflicting payments row resembles gateway traffic, but its identity is unconfirmed. |
| October 5 `media-resize` and October 15 `auth-api` have null p95 latency | Kept the rows and excluded the missing readings from latency calculations. |
| October 9 `search` has a negative cost of −$130.28 | Set the unverified cost to null, logged the original amount, and kept the traffic metrics. |
| October 25 `ledger` appears among October 26 rows | Sorted by date, service, and region. |

All dates refer to October 2026. A dash in the dashboard means the metric is unavailable.

## Project layout

- `src/app/page.js` and `src/app/dashboard.js` serve the dashboard and handle the service filter.
- `src/app/api/usage/route.js` serves the cleaned snapshot and audit log.
- `src/app/api/usage/service-usage.json` contains the raw snapshot. The adjacent `usage-data.js` loads and normalizes it for the API and dashboard.
- `src/lib/normalize.js` handles input cleanup. `src/lib/usage-metrics.js` computes seven-day comparisons and triage order.
- `test/normalize.test.js` covers duplicates, casing conflicts, missing readings, negative costs, and data order and coverage.

## One thing I’d change

I’d add a 30-day service drill-down with daily error rate, request volume, and p95 latency. Highlighting the two seven-day comparison windows would help the operations lead see when the regression started and whether the service has begun to recover.

## With more time

1. Distinguish insufficient data from a comparison that stayed below the alert thresholds. Add service-specific thresholds once the team agrees on them.
2. Add tests for alert boundaries, zero requests, missing days, and priority sorting, plus a browser test for the service filter.
3. Show snapshot freshness and coverage. Add scheduled ingestion if the dashboard becomes a daily tool.
