# "Talking since" line and newer default year

A wrap still covers one year. Older messages contribute only one fact, the year the chat began, shown as a small handwritten note on the stats card.

## What the recipient sees
- On the stats card, under the big message count, a taped note reads: **"talking since 2019 · year 8 of this"**.
- It appears only when the chat started before the wrapped year. A chat that started this year shows nothing extra.
- Hiding names or turning off the stats card removes it too. Only the start year goes into the wrap: no old messages, dates or counts.

## What the creator sees
- The year picker opens on the newest year in the chat instead of the oldest. 2026 still comes first when the chat has it.
- On the review step the stats card shows the same line, with a "Leave out 'talking since'" toggle for anyone who'd rather not show how long it's been.

## Technical details
- `analyze(all, year)` finds the earliest non-media message across all years and, if its year is before `year`, sets an optional `stat.sinceYear: number`.
- Add `sinceYear` (optional int, 1990 to the wrapped year) to the stat schema in `wrap-schema.ts`; older wraps without it still open.
- Draft gets `hideSince?: boolean`; `buildPublished` drops `sinceYear` when it is set.
- `StatsSlide` renders the note when `sinceYear` exists: "year N of this" with N = year − sinceYear + 1.
- `create.tsx`: the default year falls back to the most recent year, not `years[0]`.
- Tests: sinceYear is set only for chats started earlier; it is never later than the wrapped year; hideSince removes it from the published wrap; wraps without it still validate.
