# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Netlify deployment

The site is deployed at https://chatwrapp.netlify.app/. The existing Nitro integration supports
Netlify Functions for server rendering, server functions, and share/management URLs.
`netlify.toml` selects the Netlify preset and publishes `dist`; Nitro generates the
server function and routing rules. Do not add an SPA `/* /index.html 200` fallback,
another router, or a second TanStack/Vite plugin stack.

### Netlify backend and publishing workflow

1. Deploy the updated GitHub commit to the existing Netlify site. The server
   detects Netlify's automatic `SITE_ID` / Blobs context and uses the private,
   site-wide `chatwrap-wraps` Blobs store. No Cloud service-role key is needed.
   `netlify.toml` selects `netlify-blobs` for build checks; variables declared
   there are build-only. Runtime detection does not rely on those variables.
   If overriding `CHATWRAP_STORAGE` in Netlify, set it to `netlify-blobs` for
   both Builds and Functions. Never paste Lovable Cloud server credentials.
2. The existing flow stays: import → review → preview → publish → share.
   Chat import and instant analysis happen in the browser. Only approved cards
   are persisted; supporting evidence is stripped again server-side.
   Publication retries reuse the same secure attempt credentials, returning the
   existing link only when the management hash and content both match. A lost
   response does not need to create a duplicate wrap.
3. Share links return content only. The separate `/manage/$slug#token` link
   authorizes management using a SHA-256 hash; plaintext tokens are not stored
   on the server. Turning a link off blocks new recipient reads immediately.
   Responses are marked `no-store`; already downloaded content cannot be recalled.
   `/my-wraps` lists validated private links saved in the current browser. It
   does not upload that list, and it cannot recover links after browser storage
   is cleared. Storage failures never hide a successfully published link.
4. Netlify reads the build command and publish directory from `netlify.toml`.
   Use Bun for dependency installation with the committed `bun.lock`, then Netlify
   checks the environment and runs the existing production build. The current
   Lovable preview keeps its own deployment target; no hosting switch is made
   inside the editor. Keep generated `.netlify/` output out of source commits.
5. After redeploying, test a real chat import, curation, publish,
   opening the share URL directly and after refresh, opening the secret management
   URL, turning the link off, and confirming the share URL becomes unavailable.
   Do not print, screenshot, or log management tokens during checks.

Lovable preview continues using the existing Cloud store. Netlify's store is
separate: previously created Cloud links/data are not migrated. There is no
automatic fallback between stores on errors. Native Blobs is provisioned by
Netlify's Functions runtime; the build readiness check cannot verify that
runtime access works. This needs the post-deployment flow check above.

For a separately controlled compatible backend, `CHATWRAP_STORAGE=cloud`
requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Builds and Functions.
This is not a way to export Lovable Cloud credentials. The current Cloud table
and its access rules are unchanged.

### Optional on-device note drafting

The optional note-drafting feature runs `@mlc-ai/web-llm` in a browser Worker
using `Llama-3.2-1B-Instruct-q4f16_1-MLC`, or the `q4f32_1` version when the
WebGPU adapter lacks `shader-f16`. It needs a secure context, a WebGPU adapter,
and sufficient GPU memory (the engine estimates about 879 MB for f16 and 1129 MB
for f32; total device requirements can be higher). No server key is needed on
Lovable or Netlify. The model download is around 1 GB or more, not a
guaranteed size; files come from WebLLM's model/library hosts and the browser
may cache them, subject to quota, eviction and private-browsing restrictions.
Model downloads contact external hosts. The optional note uses approved,
name-hidden card content, runs on-device after consent, and can be edited before
publishing. Cancellation, navigation, failure, completion and a 15-minute
inactivity timeout terminate the Worker. Unsupported browsers never download
the model automatically.

### Remote caption workshop

The private management page can suggest alternate captions for an already
approved wrap. Explicit consent is required before sending its saved cards to
AI. Raw exports, evidence, removed quotes, stats, and quizzes are not sent.
Suggestions are editable and previewable; publishing creates a separate copy,
leaving the original unchanged. AI wording still requires human review.

Lovable preview uses managed Gateway access. On Netlify the feature is off by
default. Enabling it requires `CHATWRAP_AI_ENABLED=true` and a valid, private
`LOVABLE_API_KEY` for Functions, configured outside the repository. Never use a
`VITE_` prefix. SDK calls read the key internally. The feature uses the workspace
default text model and consumes the owner's AI credits; Chatwrap remains free
for its users. A management token authorizes access to a wrap, but is not an
anti-abuse mechanism: anyone can publish a new wrap. Configure spending limits
and a platform-level abuse protection strategy before enabling public AI.
No custom rate limiter is implemented.

### Production verification and remaining limits

On 2026-12-05 the live Netlify site passed sample publication, direct recipient
refresh, private-link management, and disabled-link refresh. This covers the
previously deployed backend, not every subsequent change. Redeploy this commit
and repeat those checks before claiming the updated version is live.
Automated regressions cover malformed browser storage, blocked link storage,
hidden aliases and phrases, invalid dates, and BOM-prefixed exports.
The preview also passed a fictional text-file import, hidden-name publication
with browser storage intentionally blocked, real AI generation and edited-copy
publication, mobile stats/quiz rendering, keyboard answer selection, saved-link
recovery, and intentionally failed publishing/management requests.

This is not a guarantee of zero defects or uninterrupted service. Provider
outages, usage limits, load/abuse tests, real-device coverage, backups/recovery,
and the new Netlify AI configuration still need operational verification.
No accounts, pricing, or Agent Runners changes are included.
