# Project Trackers

Track projects, tasks and due dates with a small team. One Next.js 16 app: pages
and API together, with MongoDB (Mongoose) for storage.

- `app/`: pages, plus the API under `app/api/`
- `components/`, `lib/`: UI and browser code
- `lib/domain.js`: statuses, roles and limits shared by the UI and API
- `lib/server/`: models, sessions and API logic (never import this from the UI)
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
delete everything.** Everyone acts as one built-in Admin, created on first
use, so step 3 can be skipped. To turn login on, set
`NEXT_PUBLIC_LOGIN_ENABLED=true` and a `JWT_SECRET`, then restart or rebuild.
People added while login was off need a password set on the Users page first.

## Upgrading existing data

1. `npm run migrate -- --dry-run` shows what would change and writes nothing.
2. `npm run migrate` saves a backup in `backups/`, then gives projects their codes,
   copies tasks into issues and renames the old member role. The `tasks`
   collection is kept. Running it again is safe.

## Roles (login on)

| | Member | Project Manager or owner | Admin |
| --- | --- | --- | --- |
| See a project | If a member | Theirs | All |
| Log and edit issues | Yes | Yes | Yes |
| Edit or archive a project, manage members | No | Yes | Yes |
| Delete an issue (hidden, never erased) | No | No | With a reason |
| Users, audit log | No | No | Yes |

Anyone can create a project and becomes its owner. The database stores Admin as
`superadmin`. New accounts must change their password on first login; five wrong
passwords lock an account for 15 minutes. Statuses, severities, categories, file
types and these limits are in `lib/domain.js`.

## Uploads

Files go to `UPLOAD_DIR` (default `storage/`), never the public folder, and are
served only to people who can see the issue. Use a host with a persistent disk:
serverless hosts lose these files.

## Deploy

Deploy the repository root as a Next.js app, or run `npm run build` and
`npm start`. Set `MONGODB_URI`, plus `JWT_SECRET` if login is on, in the host's environment;
`MONGODB_DB`, `JWT_EXPIRES_IN`, `COOKIE_NAME` and `NEXT_PUBLIC_APP_NAME` are
optional. In production, login requires HTTPS and the placeholder `JWT_SECRET` is
rejected. With MongoDB Atlas, allow the host's addresses under Network Access.

When self-hosting, put a reverse proxy in front: login rate limiting relies on
the `X-Forwarded-For` header it sets.
