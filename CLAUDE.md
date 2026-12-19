# DozyDesk web app

PG (paying guest) management tool, used in desktop browsers. This repo is the web frontend only;
the backend and marketing website live in separate repos, and mobile users have their own app.
Do not add a desktop or mobile shell.

## Stack
React 19 + TypeScript (strict) + Vite. Tests: Vitest + Testing Library. Package manager: npm.

## Commands
- `npm run dev`: run the app at http://localhost:3000 (the only origin the backend's CORS allows)
- `npm run typecheck && npm run lint && npm run format:check && npm test`: run before every commit
- `npm run build`: production build in `dist/`

## Layout
See `src/CLAUDE.md`.

## Rules
- Do only what was asked. No new dependency without a stated reason.
- Never commit secrets. Anything shipped in the app, including `VITE_*` variables, is public.
- The backend enforces authentication and permissions; UI checks are only for convenience.
- Sessions: access token in memory, refresh token in `sessionStorage`. Move to `HttpOnly` cookies when
  the backend supports them.
- Users may have little formal education: plain words, large buttons, icon with label, few steps.
- Every visible string goes through i18n, in all of `en`, `hi`, `te`, `kn`, `ml` and `ta`. English is
  the default; people change it only in Settings.
- Roles are built in order: owner, then manager, then tenant.
- A new property is inactive on purpose until the super admin approves it (charges are agreed first).
- Product and design reference: `../dozydesk-app/docs/`. API reference: `../dozydesk-backend/.claude/docs/`.
- Do not edit the backend unless asked.
- Tenant data (names, phone numbers, ID documents, payments) is sensitive: never log it.
- The Content Security Policy is in `vite.config.ts`. Do not loosen it without asking; a backend on
  another origin needs an exact `connect-src` entry.
- Hosting must use HTTPS and send `frame-ancestors 'none'` as a header (a meta tag cannot).
- TypeScript stays on 6.0.x until `typescript-eslint` supports 7.
