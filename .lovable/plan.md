# Wraps that fit the relationship

A wrap for a partner, a parent or child, or a friend group should read differently. The stats, quotes and quiz stay the same. Only the tone of the wording changes, and the creator picks it.

## How it works for the creator
- On the review step, a new question: **"Who are they to you?"** with four choices: Partner, Family, Friend, Friend group. Group chats with 3+ people start on Friend group, everything else starts on Friend.
- Picking one rewrites the default titles, captions and handwritten notes right away. Anything the creator already edited by hand stays as they wrote it.
- The preview shows the new tone right away.

## What changes per relationship (examples)
```text
                 Partner                  Family                    Friend / group
Cover note       "for you, love."         "from your favourite kid" "someone made you a little something."
Stats note       "ok so. we never shut up" "you two kept in touch"   "ok so. you lot talked a lot."
Night owl award  "Up Too Late Together"    "Should've Been Asleep"   "Night Owl"
Check-ins card   "the little ways you      "always checking in"      "a nudge before, a check-in after."
                  looked after me"
End note         "same time next year? x"  "love you. call me."      "same time next year?"
```
Family has two directions, so it gets a small follow-up: "I'm the parent / I'm the child". That flips lines like "from your favourite kid" and "from Mum/Dad".

## Safety for family wraps
- Partner wording never appears in a family wrap. No romance-coded award names or emojis (no ❤️‍🔥, no "lovebirds").
- For Family, the "Up Too Late" and "Best Punchline" awards use neutral names.

## Technical details
- Add a `relationship` field to the draft and the published wrap: `"partner" | "family-parent" | "family-child" | "friend" | "group"`, optional (older wraps count as friend).
- New `src/lib/tone.ts` holds a copy table keyed by relationship and card kind. `analyze.ts` keeps producing the facts; the default titles and captions come from `tone.ts`. User edits in `draft.edits` always win.
- StorySlides hand notes (cover, stats aside, end) read the tone from the wrap.
- All tone text still goes through `buildPublished` so hidden names apply.
- Tests: each relationship picks its own wording; user edits survive a relationship change; family wraps contain no partner terms; old wraps without the field still open.
