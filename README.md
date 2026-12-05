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
   Raw exports and analysis remain in the browser. Only approved cards are
   validated and persisted; supporting evidence is stripped again server-side.
3. Share links return content only. The separate `/manage/$slug#token` link
   authorizes management using a SHA-256 hash; plaintext tokens are not stored
   on the server. Turning a link off blocks new recipient reads immediately.
   Responses are marked `no-store`; already downloaded content cannot be recalled.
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

No accounts, pricing, design, AI processing, or Agent Runners changes are included.
