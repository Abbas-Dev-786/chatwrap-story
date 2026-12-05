# Submit Chatwrap to Netlify Unwrapped (Week 1)

## Fit with the rules
- Theme: **Gifting**. A wrap is a gift you make from a shared chat and send to a friend, partner or group.
- Netlify primitive: **Netlify Server**. Netlify Functions render the share and manage pages and run publishing, while Netlify Blobs saves each approved wrap behind its private link. Without them nobody can send a wrap, so this counts as a core feature.
- Free and live: there's no pricing or sign-in, and the paid AI captions stay off on Netlify.
- Deadline: Monday Dec 7, 11:59pm PT. Nothing new gets deployed to production after you submit.

## Steps
1. **Lock the final version.** Redeploy the latest commit (with zip import and on-device AI) to chatwrapp.netlify.app. The live site still runs an older version.
2. **Check the live site.** On the site, test a .txt import, a .zip import, the sample chat, review, publish, opening the share link and refreshing it, the manage link, turning a link off, and My wraps. Also check how it looks on a phone. Fix anything that breaks, then redeploy once more.
3. **Gift-focused wording (small).** Change a few lines on the home page and the share screen to say "make it, send it as a gift" (for example "Wrap your year together and send it to them"). Keep the scrapbook design and make the copy sound human.
4. **Share preview.** Set the page title, description and link preview text so a shared wrap link reads like a gift ("Someone made you a Chatwrap").
5. **Submission write-up.** Draft the entry: the pitch, which theme, how it uses Netlify Server (Functions and Blobs), the privacy model (chats never leave the browser), a demo path using the sample chat, the live URL and the repo. Save it to your Files.
6. **Freeze.** After you submit, make no production deploys until the winners are announced. Keep working in Lovable only if Netlify isn't set to auto-deploy, or pause auto-publishing in Netlify.

## Technical details
- No changes to how wraps are stored. Blobs storage (`chatwrap-wraps`, strong consistency) is already the Netlify primitive in use.
- Keep `CHATWRAP_AI_ENABLED` unset on Netlify so the app stays free with no spending.
- Before freezing, turn off Netlify branch auto-deploys (or lock publishing), so a push from Lovable can't break the freeze rule.

## Open points
- Agent Runners isn't used. Netlify Server alone qualifies.
- I need your Netlify team or project name and repo link for the write-up.
