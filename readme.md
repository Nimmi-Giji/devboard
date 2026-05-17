# DevBoard

A full-stack, real-time collaborative issue tracker built with React, Node.js, PostgreSQL, Socket.IO, and Redis.

<!-- ![DevBoard Kanban Board](https://placehold.co/900x450/1e293b/94a3b8?text=DevBoard+Kanban+Board) -->

---

## Features

- **JWT Authentication** — access + refresh token rotation, HttpOnly cookies
- **Role-Based Access Control** — OWNER / ADMIN / MEMBER / VIEWER per project
- **Real-time updates** — Socket.IO with Redis pub/sub; drag a card and every connected user sees it instantly
- **Kanban board** — drag-and-drop across five status columns
- **Issue management** — per-project issue numbers, filtering by status / priority / label / assignee
- **Comments** — live comment threads with edit and delete
- **File attachments** — upload images and PDFs to issues
- **Members management** — invite by email, change roles, remove members

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Data fetching | TanStack React Query |
| Backend | Node.js + Express |
| Real-time | Socket.IO + Redis adapter |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Cache / Pub-Sub | Redis 7 |
| Auth | JWT (access + refresh) + bcrypt |
| Validation | Zod |
| Dev environment | Docker Compose |

---

## Project Structure

```
devboard/
├── docker-compose.yml          # Postgres + Redis for local dev
├── server/                     # Express API + Socket.IO
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/             # db, redis, roles, upload
│   │   ├── controllers/
│   │   ├── middlewares/        # auth, RBAC, validation, error handler
│   │   ├── routes/
│   │   ├── services/           # business logic
│   │   ├── socket/             # Socket.IO setup, handlers, emitter
│   │   └── utils/
│   └── index.js
└── client/                     # React SPA
    └── src/
        ├── api/                # axios instance + API modules
        ├── contexts/           # AuthContext, SocketContext
        ├── hooks/              # useSocket
        ├── pages/              # Login, Register, Projects, Board, Issue, Members
        └── components/         # Navbar, Board, Column, IssueCard, CommentThread …
```

---

## Getting Started

### Prerequisites
- Docker Desktop (running)
- Git

### Run it

```bash
git clone https://github.com/YOUR_USERNAME/devboard.git
cd devboard

cp .env.example .env
# Open .env and set your own JWT secrets

docker compose up --build
```

Open http://localhost — the full app is running.

To stop: `docker compose down`
To wipe the database: `docker compose down -v`

### For development (hot reload)
If you want to edit code and see changes without rebuilding Docker images:

```bash
# Terminal 1 — infrastructure only
docker compose up db redis

# Terminal 2 — backend with hot reload
cd server && npm run dev

# Terminal 3 — frontend with hot reload
cd client && npm run dev
```
## API Overview

Base URL: `/api/v1`

| Method | Endpoint | Description | Min Role |
|---|---|---|---|
| POST | `/auth/register` | Create account | — |
| POST | `/auth/login` | Login | — |
| POST | `/auth/refresh` | Refresh access token | — |
| POST | `/auth/logout` | Revoke refresh token | Auth |
| GET | `/auth/me` | Current user | Auth |
| GET / POST | `/projects` | List / create projects | Auth |
| GET / PATCH / DELETE | `/projects/:id` | Read / update / delete | Viewer+ |
| GET / POST | `/projects/:id/members` | List / invite members | Viewer / Admin |
| PATCH / DELETE | `/projects/:id/members/:mid` | Update role / remove | Admin |
| GET / POST | `/projects/:id/issues` | List / create issues | Viewer / Member |
| GET / PATCH / DELETE | `/projects/:id/issues/:n` | Read / update / delete | Viewer / Member / Admin |
| POST / PATCH / DELETE | `/projects/:id/issues/:n/comments` | Comment CRUD | Member |
| GET / POST / DELETE | `/projects/:id/issues/:n/attachments` | Attachment CRUD | Viewer / Member |

---

## Socket.IO Events

Clients join a project room with `join:project` and receive:

| Event | Trigger |
|---|---|
| `issue:created` | New issue created |
| `issue:updated` | Issue status / fields changed |
| `issue:deleted` | Issue deleted |
| `comment:added` | New comment posted |
| `comment:updated` | Comment edited |
| `comment:deleted` | Comment removed |
| `member:joined` | User invited to project |
| `member:removed` | User removed from project |
| `member:roleUpdated` | Member role changed |
| `presence:online` | User entered the project room |
| `presence:offline` | User left or disconnected |

---

## Environment Variables Reference

### Server (`server/.env`)

| Variable | Description |
|---|---|
| `PORT` | Express server port (default `4000`) |
| `NODE_ENV` | `development` or `production` |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL (e.g. `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL (e.g. `7d`) |
| `CLIENT_URL` | Frontend origin for CORS |

### Client (`client/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_SOCKET_URL` | Backend socket URL |

---

## Security Highlights

- Passwords hashed with bcrypt (cost factor 12)
- Refresh tokens stored as SHA-256 hashes, rotated on every use
- HttpOnly + Secure + SameSite cookie for refresh token
- All inputs validated with Zod before hitting the database
- Rate limiting on auth routes (5 req/min per IP)
- Helmet.js sets security headers on every response
- CORS restricted to known CLIENT_URL origin
- RBAC enforced at middleware layer
- SQL injection impossible via Prisma parameterised queries
- File uploads restricted by MIME type and size (10 MB max)

---

## License

MIT