# More AI in Chatwrap: six upgrades

All six ideas, built in order of value for the hackathon. The privacy rules stay the same: the raw chat is read only on the creator's device, online AI sees only approved cards, and counts and quiz answers stay exact.

## Build order
```text
1 Relationship tone   (works everywhere, no AI needed for the basics)
2 Caption tone presets (online caption feature)
3 Letter on the last card (on-device AI, editable)
4 Smarter quiz         (on-device AI, answers checked against real messages)
5 Better "Remember when?" stories (on-device AI)
6 Mood across the months (counts exact, AI writes only the labels)
```

## 1. Relationship tone
- Review step asks "Who are they to you?": Partner, Family (I'm the parent / I'm the child), Friend, Friend group. Group chats start on Friend group.
- The default titles, captions, award names, cover note and end note come from a fixed set of wordings for each relationship, so this also works on phones without on-device AI. Wording the creator edited by hand is kept.
- The on-device and caption AI both get the relationship, so their wording matches.
- Family wraps never get romantic wording or emojis.

## 2. Caption tone presets
- In the caption feature on the manage link: Sweet, Funny, Dry and Heartfelt buttons. Each asks for suggestions in that tone. Review, edit and "publish as a copy" stay as they are.

## 3. Letter on the last card
- Optional "Write them a note" on the review step. On-device AI drafts 3–5 sentences from the approved cards only, and the creator edits it or writes their own. Without on-device AI it's a blank box with a prompt.
- Shown on the end card as a handwritten note, "— from [sender]".

## 4. Smarter quiz
- On-device AI suggests up to 4 questions like "Who said they'd 'definitely be on time'?" Each must cite a real message. The right answer is always that message's author, and the other choices are the other people in the chat.
- Suggestions sit in the review step next to the existing quiz cards, so the creator can keep or remove them.

## 5. Better "Remember when?" stories
- On-device AI looks at plan → build-up → payoff across nearby days and writes a title and a short caption for each. The card shows 2–3 real quotes in date order, copied from the chat.
- Stories that cite messages outside one stretch of time, or messages the AI wasn't shown, are thrown out.

## 6. Mood across the months
- New "Our months" card: a bar for each month (or each week for short periods) from exact message counts, and a one- or two-word label for the busiest and quietest stretches ("chaotic", "quiet spell").
- Labels come from on-device AI when available, otherwise from simple rules (a spike, a drop, late nights).

## Technical details
- `relationship` on the draft and the wrap: `partner | family-parent | family-child | friend | group`, optional (older wraps count as friend). The wording table lives in `src/lib/tone.ts`; `analyze.ts` keeps producing the facts.
- Local worker gets new task types (`letter`, `quiz`, `story`, `mood`), each with its own JSON schema, output limit and checks in `local-analysis.ts`: cited IDs must be in the window, quotes are rebuilt from the export, quiz answers are set by code, mood bars come from counts.
- Letter input is only the approved card text after name hiding; the draft letter stays on the device until published.
- New card section `months` (stat-like series of counts) and optional `letter` on the wrap; schema limits on length; older wraps still open.
- Caption feature: add a `tone` field to the request and the system prompt; same model (`openai/gpt-6-astra`) and same limits; still off on Netlify unless enabled.
- The player gets a new slide and theme for "Our months"; the end slide shows the letter.
- Tests: tone wording per relationship and no romantic wording in family wraps; edits survive a tone change; invalid local outputs rejected for each task; quiz answers always match the cited author; mood bars equal real counts; letter and relationship go through name hiding; older wraps validate.
- On-device generation can't run in this sandbox (no graphics card), so 3–6 are checked with mocked model output; real-device testing is still needed.
