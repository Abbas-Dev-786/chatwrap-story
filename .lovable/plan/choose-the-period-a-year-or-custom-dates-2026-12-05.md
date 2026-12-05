# Choose the period: a year or custom dates

Creators can wrap a whole year, as now, or pick their own start and end dates, for example "since we met", "our first year", "this summer" or "the semester abroad". A "talking since" note shows up when the chat began before the chosen period.

## What the creator sees
On the upload step, the period row becomes:
```text
Period:  [2026] [2025] [2024]  [Custom dates]
                               From [12 Mar 2024]  To [11 Mar 2025]
                               "2,140 messages in this period"
```
- The year buttons work as now and open on the newest year.
- **Custom dates** shows two date fields limited to the chat's first and last day. The message count updates as the dates change. Find our moments stays disabled while there are no messages in the range or the end is before the start.
- Optional label for the period, for example "our first year". If it's blank, the wrap uses the dates ("12 Mar 2024 – 11 Mar 2025").

## What the recipient sees
- The story header and cover show the label or dates where the year used to be.
- Wording that says "this year" switches to "in these months" (or the label) for custom periods. The end card says "that was us." instead of "that was 2026."
- Stats card note: **"talking since 2019"** when the chat started before the period, which the creator can turn off on the review step.

## Technical details
- New `Period = { from: string; to: string; label?: string }` (ISO dates, inclusive by day). A year is `{from: "YYYY-01-01", to: "YYYY-12-31"}`.
- `analyze(all, period)`, `coverageFor(all, period)` and `selectLocalWindows(all, period)` filter by range instead of `getFullYear() === year`. Year-based copy gets `periodText(period)`; `example-wrap.ts` passes the 2026 period.
- Local AI windows stay spread across the period, the same as across a year now.
- `WrapContent` keeps `year` (the end year, for older wraps and quiz text) and adds optional `period` and `stat.sinceYear`; the schema caps the range (from ≤ to, ≤ 10 years) and the label length (60). Older wraps without `period` show their year as before.
- Draft gets `hideSince?: boolean`. `buildPublished` passes the label through name hiding and drops `sinceYear` when hidden.
- create.tsx: period state instead of year state, with a fallback to the most recent year.
- Tests: messages outside a custom range are excluded; one-day and cross-year ranges work; a reversed or empty range blocks analysis; sinceYear is set only when the chat began earlier, and hideSince removes it; older wraps still validate.
