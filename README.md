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

Netlify hosting is prepared, not deployed. The existing Nitro integration supports
Netlify Functions for server rendering, server functions, and share/management URLs.
`netlify.toml` selects the Netlify preset and publishes `dist`; Nitro generates the
server function and routing rules. Do not add an SPA `/* /index.html 200` fallback,
another router, or a second TanStack/Vite plugin stack.

### Before deploying

1. Connect this project's Git repository to a new or existing Netlify site.
2. Resolve private backend access **before enabling deployment**. Chatwrap currently
   uses Lovable Cloud's managed server credential for wrap creation, viewing, and
   management. That credential is not exportable or available to copy into Netlify.
   A Netlify server cannot use the public browser key as a replacement: the wraps
   table intentionally permits no direct public reads or writes.
   Full deployment therefore needs a separately controlled compatible backend
   and data migration, or a separately designed secure bridge to the hosted backend.
   Neither is implemented by this hosting-preparation change. Keep the current
   backend and its access rules unchanged until that work is agreed and tested.
3. Once that access is resolved, set these environment variables in Netlify:

   | Variable | Purpose | Scope |
   | --- | --- | --- |
   | `VITE_SUPABASE_URL` | Browser backend address | Builds |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Public browser key | Builds |
   | `SUPABASE_URL` | Server backend address | Builds and Functions |
   | `SUPABASE_SERVICE_ROLE_KEY` | Private server access for a backend you control | Builds and Functions |

   Never add private credential values to the repository or prefix them with `VITE_`.
   The readiness check reports missing variable names, never their values;
   it checks presence only, not connectivity or whether credentials are valid.
4. Netlify reads the build command and publish directory from `netlify.toml`.
   Use Bun for dependency installation with the committed `bun.lock`, then Netlify
   checks the environment and runs the existing production build. The current
   Lovable preview keeps its own deployment target; no hosting switch is made
   inside the editor. Keep generated `.netlify/` output out of source commits.
5. Before switching the public address, test a real chat import, curation, publish,
   opening the share URL directly and after refresh, opening the secret management
   URL, turning the link off, and confirming the share URL becomes unavailable.
   Do not print, screenshot, or log management tokens during checks.

Raw chat parsing and analysis stay in the browser. Only approved wrap content is
saved. No account, pricing, design, or Agent Runners changes are included.
