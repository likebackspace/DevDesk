# DevDesk

**DevDesk** is a production-oriented developer operating system for students, programmers, and software engineers.

It combines a productivity workspace, personal knowledge base, DSA tracker, project manager, GitHub dashboard, learning roadmap, analytics, and an AI assistant — with modular architecture so new modules can be added without rewriting the core.

> Your entire developer life. One workspace.

## Features

- Email/password authentication with hashing, rate limiting, lockouts, verification & reset flows
- Onboarding wizard that personalizes roadmaps and recommendations
- Customizable developer dashboard
- Markdown knowledge base with version history and knowledge graph
- Code snippet manager (Monaco) with copy, tags, and public slugs
- DSA tracker with charts and SM-2-inspired spaced repetition
- Projects (kanban, milestones, comments) and full task management
- Calendar, bookmarks, notifications, achievements/XP
- GitHub provider abstraction (real OAuth or mock fallback)
- AI provider abstraction (OpenAI-compatible or mock fallback)
- Global search + command palette (`Ctrl/Cmd+K`)
- Public developer profiles (`/u/:username`)
- Admin panel with RBAC
- Socket.io presence/comments foundation
- Docker Compose for MongoDB, Redis, API, and client

## Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, React Router, TanStack Query, RHF + Zod, Framer Motion, Recharts, Monaco, Lucide |
| Backend | Node.js, Express, TypeScript, Socket.io, Zod |
| Database | MongoDB + Mongoose |
| Infra abstractions | Redis cache, email, file storage, AI, GitHub |

## Architecture

```text
devdesk/
├── client/                 # Vite React SPA
├── server/                 # Express REST + Socket.io API
├── docs/                   # API and product docs
├── docker-compose.yml
└── .env.example
```

Business logic lives in **services**. Controllers/routes stay thin. External systems are behind **provider interfaces** so the app remains functional when credentials are missing.

## Quick start (local)

### Prerequisites

- Node.js 20+
- MongoDB 7+ (or let the API fall back to in-memory Mongo for development)
- Optional: Redis, GitHub OAuth app, AI API key

### Install

```bash
cp .env.example .env
npm install
```

### Run MongoDB (recommended)

```bash
# Docker
docker compose up -d mongo redis

# Or a local mongod listening on mongodb://localhost:27017
```

### Seed demo data

```bash
npm run seed -w server
```

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| User | `demo@devdesk.app` | `Demo@12345` |
| Admin | `admin@devdesk.app` | `Admin@12345` |

### Start development

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:4000
- Health: http://localhost:4000/api/health

## Environment variables

See [`.env.example`](./.env.example). Never commit real secrets.

Important keys:

- `MONGODB_URI`
- `JWT_SECRET`
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`
- `AI_API_KEY` / `AI_PROVIDER`
- `REDIS_URL`
- `STORAGE_*` / email SMTP settings

When GitHub or AI credentials are absent, DevDesk uses explicit **mock providers** and surfaces that fact in the UI — it does not pretend real integrations are live.

## API documentation

See [`docs/API.md`](./docs/API.md).

Consistent envelope:

```json
{ "success": true, "data": {}, "message": "Operation successful" }
```

## Testing

```bash
npm run test -w server
npm run test -w client
```

Server tests cover authentication, ownership isolation, notes/projects/tasks/DSA flows, and analytics honesty. Client includes unit coverage for shared helpers.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

Services: `mongo`, `redis`, `server`, `client`.

## Security considerations

- Passwords hashed with bcrypt; never stored plaintext
- JWT access + refresh tokens; httpOnly cookies supported
- Auth rate limiting + temporary lockout after failed logins
- Helmet, CORS allowlist, request size limits
- Zod validation on inputs
- File upload MIME/extension/size checks
- Owner-scoped queries for private resources
- Admin routes protected by RBAC
- Structured logs with secret redaction
- Audit logs for auth and admin actions

## Deployment notes

1. Set strong `JWT_SECRET` and production MongoDB/Redis URLs
2. Enable `COOKIE_SECURE=true` behind HTTPS
3. Configure real GitHub OAuth + AI provider keys
4. Put object storage in front of uploads for multi-instance deploys
5. Run `npm run build` and serve the API with `npm start -w server`
6. Serve the client `dist/` via CDN/nginx

## Future roadmap

- Semantic search over notes/snippets
- Full Google OAuth
- Team workspaces and live collaborative editing
- Stronger Redis-backed job queue for reminders/emails
- Mobile-native clients

## License

MIT
