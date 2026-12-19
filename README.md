# DozyDesk Web

Web app for PG (paying guest) management.

**Stack:** React 19, TypeScript, Vite.

## Prerequisites

Node.js 24 (22.12 or newer works) with npm.

## Setup

```bash
git clone <repo-url>
```

```bash
cd dozydesk-frontend
```

```bash
npm ci
```

## Run

```bash
npm run dev
```

Open http://localhost:5173.

## Check

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

## Build for hosting

```bash
npm run build
```

The static files are written to `dist/`. To try that build locally:

```bash
npm run preview
```

## Structure

```
src/
  app/          app root
  features/     one folder per feature
  components/   shared UI
  lib/          shared non-UI code
  styles/       global styles
  test/         test helpers
```
