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

Open http://localhost:3000.

The app calls the backend at `http://localhost:8000/api/v1`. To use another address, copy
`.env.example` to `.env` and change `VITE_API_URL`. The backend must allow this app's origin (CORS).

## Super admin

The super admin approves new properties. Create the account in the backend folder, then log in here
with its phone number and password:

```bash
./venv/bin/python manage.py createsuperuser
```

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
  styles/       design tokens and global styles
```
