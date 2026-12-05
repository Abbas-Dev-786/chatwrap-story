<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Chat exports are parsed and analyzed in the browser only (src/lib/parse-whatsapp.ts, analyze.ts); never send raw chat text to the server. Why: privacy promise shown to users.
- Only `buildPublished` (src/lib/curate.ts) output is sent to `publishWrap`; it strips evidence, removed quotes and hidden names. Why: recipients must see only the approved version.
- Wrap access goes through src/lib/wraps.functions.ts and server-only workflow/storage adapters; Cloud's `wraps` table keeps RLS with no policies, while Netlify uses a private site-wide Blobs store with strong consistency and conditional writes. Why: unlisted links and SHA-256 management tokens remain the only credentials on either host.
- No accounts: creators manage a wrap with the secret link /manage/$slug#token. Why: free, sign-in-less tool.
- Netlify deployments use the existing Nitro `netlify` preset through `netlify.toml`; keep the Lovable Vite wrapper and default build unchanged. Why: Netlify Functions can serve Start routes without breaking Lovable previews.
- Netlify builds must pass `scripts/check-netlify-env.mjs`; native Blobs uses Netlify's runtime context rather than exported Cloud credentials, and explicit Cloud mode must still check private access. Why: saving wraps must not weaken Cloud RLS or disclose managed credentials.
- Storage selection is server-only: Netlify's SITE_ID/context selects native storage, otherwise use Lovable Cloud; fail on unknown explicit settings and never fall back after an access error. Why: failed persistence must not silently switch datasets.
- Chatwrap intentionally omits Cloud bearer attachment from src/start.ts; keep CSRF protection and verify secret management links inside server handlers. Why: the no-account Netlify workflow must not depend on browser Cloud credentials.
- Optional caption AI is secret-link-authorized, consumes only persisted approved cards after explicit consent, and returns validated suggestions for review and publication as a separate copy; it cannot change quotes, quizzes, counts, or the original link. Why: AI must not bypass curation or the raw-export privacy boundary.
- Netlify AI is disabled unless CHATWRAP_AI_ENABLED=true is configured server-side; keep model calls in captions.server.ts through the generated Gateway SDK types. Why: external hosting needs private gateway access and owner spending controls before paid inference is exposed.
- Hidden-name substitutions run once with literal replacements and a safe alias for blank inputs; all recipient fields, dictionary phrases included, pass through curation. Why: cascading substitutions and blank aliases must not leak original names.
- Publication callers generate one secure attempt credential pair and reuse it on retries; storage must return the existing link only when the management hash and content both match. Why: lost responses must not create duplicate wraps or overwrite someone else's content.
- /my-wraps reads validated private-link records from browser storage only after hydration; storage failure must never prevent displaying a successfully published link. Why: no-account creators need recovery without uploading a private-link list.
- Local conversation inference uses WebLLM only in a dedicated browser Worker, dynamically reached after explicit download consent; never route raw conversations through the remote caption Gateway. Why: on-device analysis preserves the raw-export privacy boundary.
- Local AI sees bounded, year-distributed conversation windows; validate cited IDs against each window and reconstruct quotes from the original export, leaving counts and quiz answers deterministic. Why: generated wording must not fabricate source messages or alter measured facts.
- Terminate local Workers on cancellation, unmount, completion, errors or timeout; retain instant analysis on unsupported devices and failed model loads. Why: GPU resources and large downloads must not trap creators or block publication.
- Import .txt and .zip exports through browser-only import-chat.ts; inflate only visible text entries with bounded sizes and require a choice for multiple chats. Why: archives must preserve privacy, ignore media and avoid ambiguous imports or excessive memory use.
- Wrap periods are a whole year or a day-inclusive custom range via src/lib/period.ts; older wraps without `period` remain whole-year, and only the chat's start year (sinceYear) may come from outside the period. Why: one span per wrap keeps stats exact while allowing anniversaries.
- Relationship wording lives in src/lib/tone.ts as templates keyed by card `kind`/`vars` (draft-only, never published); creator edits in draft.edits always win and family tones never use romantic wording. Why: tone changes must not overwrite the creator's words or misfit family wraps.
- On-device tasks (analyze incl. quiz/story/mood, letter) share one Worker protocol; quiz answers come from the cited message's author, stories need 2–3 ordered messages within 14 days, mood labels only name existing buckets, and letters use only approved, name-hidden cards. Why: AI words things, code decides facts.
