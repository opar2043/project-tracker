# Project Tracker

Track projects, tasks and due dates with a small team. One Next.js 16 app: pages
and API together, with MongoDB for storage.

- `app/`: pages, plus the API under `app/api/`
- `components/`, `lib/`: UI and browser code
- `lib/server/`: database, sessions and API logic (never import this from the UI)
- `scripts/seed.mjs`: creates the first account

## Setup

1. `npm install`
2. `cp .env.example .env.local`, then set `MONGODB_URI`, `JWT_SECRET` (for
   example from `openssl rand -hex 32`), `SUPERADMIN_EMAIL` and
   `SUPERADMIN_PASSWORD`
3. `npm run seed`
4. `npm run dev`, then open http://localhost:3000

## Login

Login is off by default: **anyone who can open the app can view, change and
delete everything.** Everyone acts as one built-in superadmin, created on first
use, so step 3 can be skipped. To turn login on, set
`NEXT_PUBLIC_LOGIN_ENABLED=true` and a `JWT_SECRET`, then restart or rebuild.
People added while login was off need a password set on the Users page first.

## Roles (login on)

| | Admin | Superadmin |
| --- | --- | --- |
| Create projects | Yes | Yes |
| See projects | Owned or joined | All |
| Edit or delete projects | Owned | All |
| Manage tasks | In visible projects | All |
| Manage users | No | Yes |

## Deploy

Deploy the repository root as a Next.js app, or run `npm run build` and
`npm start`. Set `MONGODB_URI`, plus `JWT_SECRET` if login is on, in the host's environment;
`MONGODB_DB`, `JWT_EXPIRES_IN`, `COOKIE_NAME` and `NEXT_PUBLIC_APP_NAME` are
optional. In production, login requires HTTPS and the placeholder `JWT_SECRET` is
rejected. With MongoDB Atlas, allow the host's addresses under Network Access.

When self-hosting, put a reverse proxy in front: login rate limiting relies on
the `X-Forwarded-For` header it sets.
