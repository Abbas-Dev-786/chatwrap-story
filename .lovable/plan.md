# Gift-themed polish for Chatwrap

Goal: make a wrap read as a present you make for someone and send, not a report about a chat. Wording and small visual touches only; parsing, publishing and storage stay as they are.

## What changes

1. **Home page**
   - Headline and intro say it's for someone: "Make them a year they can open."
   - Steps change to: Export the chat, Keep the good bits, Wrap it and send it.
   - Example section heading becomes "This is what they unwrap."
   - Add one handwritten aside next to the main button, for example "a gift that costs nothing".

2. **Making a wrap**
   - New "Who's it for?" field on the review step (optional, used on the opening card and the share text), plus an optional short note from the sender.
   - Publish button becomes "Wrap it up & get the link"; the done screen says "It's wrapped." with "Send this to them" and "Keep this one for you (it lets you turn it off)".
   - Ready-to-send message with a copy button: "I made you something. Open it when you have a minute: <link>".

3. **Opening a wrap (recipient)**
   - A new gift-tag opening card before the stories: "For [name], from [sender]" with the sender's note, a washi-taped tag and a "tap to unwrap" hint, plus a short ribbon-pull animation (skipped when motion is reduced).
   - Last card ends with "Made for you by [sender]" and "Make one back" leading to the create page.

4. **Share previews**
   - Link previews read "Someone made you a Chatwrap" / "Open it, it's your year together." and do not include names or chat content.
   - The page title and description change to the gift wording.

## Technical details
- `recipientName` and `senderNote` are optional, length-limited fields added to the draft and to the published wrap schema; both go through the curation step (hidden-name substitution applies) inside `buildPublished`. Older wraps without them still open.
- The gift-tag card goes in StorySlides/WrapPlayer as slide 0 and counts toward the progress bars.
- Share-page meta uses fixed generic text, never wrap content.
- Tests: the schema accepts wraps without the new fields, and hidden names are replaced inside recipientName and senderNote.
- Afterward: redeploy to chatwrapp.netlify.app, check the live site, then stop deploying.
