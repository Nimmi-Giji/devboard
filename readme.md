# DevBoard

A full-stack, real-time collaborative issue tracker built with React, Node.js, PostgreSQL, Socket.IO, and Redis.

![DevBoard Kanban Board](https://placehold.co/900x450/1e293b/94a3b8?text=DevBoard+Kanban+Board)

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

## Deployment

See the [Deployment Guide](#deployment-guide) section below.

---

## Deployment Guide

### Backend — Railway

1. Push your repo to GitHub.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → select `devboard`.
3. Set the **root directory** to `server`.
4. Add a **PostgreSQL** plugin and a **Redis** plugin from the Railway dashboard.
5. Railway auto-populates `DATABASE_URL` and `REDIS_URL`. Add the remaining environment variables under **Variables**:

```
NODE_ENV=production
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=https://your-vercel-app.vercel.app
```

6. Under **Settings → Deploy**, set the start command to:
   ```
   npx prisma migrate deploy && node index.js
   ```
7. Railway gives you a public URL like `https://devboard-api.up.railway.app`. Copy it.

### Frontend — Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → import your GitHub repo.
2. Set **Root Directory** to `client`.
3. Add environment variables:

```
VITE_API_URL=https://devboard-api.up.railway.app/api/v1
VITE_SOCKET_URL=https://devboard-api.up.railway.app
```

4. Update your axios base URL and socket URL in the client to read from these env vars:

**`client/src/api/axios.js`** — change:
```js
baseURL: import.meta.env.VITE_API_URL
```

**`client/src/contexts/SocketContext.jsx`** — change:
```js
const socket = io(import.meta.env.VITE_SOCKET_URL, { ... })
```

5. Deploy. Vercel gives you a URL — paste it into Railway's `CLIENT_URL` variable.

### Pricing reality check (May 2026)

| Service | Free tier | Notes |
|---|---|---|
| **Railway** | $5 one-time trial credit, then $1/mo free tier | Free tier: 0.5 GB RAM, 1 vCPU. PostgreSQL + Redis plugins count toward usage. Hobby plan ($5/mo) recommended for anything persistent. |
| **Vercel** | Generous permanent free tier | Frontend static hosting is effectively free for personal projects. |
| **Cloudinary** | 25 credits/month permanently free | 25 GB storage + 25 GB bandwidth + 25,000 transformations. No credit card required. More than enough for a portfolio project. |

**Honest advice:** Railway's free tier will pause your services when the $1/month credit runs out (roughly a few days of light usage). For a portfolio project you want live 24/7, the **Hobby plan at $5/month** is the practical minimum. Vercel and Cloudinary are genuinely free for this scale.

---

## Changing the Browser Tab Name

Open `client/index.html` and update the `<title>` tag:

```html
<head>
  <meta charset="UTF-8" />
  <link rel="icon" type="image/svg+xml" href="/vite.svg" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DevBoard</title>   <!-- ← change this -->
</head>
```

To set per-page titles dynamically (e.g. show the issue title in the tab), install `react-helmet-async`:

```bash
npm install react-helmet-async
```

Wrap your app in `main.jsx`:
```jsx
import { HelmetProvider } from 'react-helmet-async'

<HelmetProvider>
  <App />
</HelmetProvider>
```

Then in any page:
```jsx
import { Helmet } from 'react-helmet-async'

// Inside IssuePage return:
<Helmet>
  <title>{issue.title} · DevBoard</title>
</Helmet>

// Inside BoardPage return:
<Helmet>
  <title>{project?.name} · DevBoard</title>
</Helmet>
```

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
- RBAC enforced at middleware layer — every route checks role
- SQL injection impossible via Prisma parameterised queries
- File uploads restricted by MIME type and size (10 MB max)

---

## License

MIT