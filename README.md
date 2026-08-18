# ReviewSphere

**ReviewSphere** is a full-stack, role-based store rating platform. Users discover stores and leave 1–5 star ratings, store owners track feedback for their businesses, and administrators manage users, stores, and platform-wide visibility from a single dashboard.

Built for the **Roxiler Systems** Full Stack Trainee coding challenge: a single login system with three distinct roles, clean REST APIs, JWT auth, PostgreSQL via Prisma, and a Next.js frontend.

**Live demo:**
- Frontend: https://happy-love-production-fa49.up.railway.app/
- Backend API: https://reviewsphere-production-8d53.up.railway.app/

---

## Features

| Role | Capabilities |
|------|--------------|
| **Normal User** | Sign up, log in, browse and search stores, submit/update a 1–5 rating per store, change password, log out |
| **Store Owner** | Log in, view a dashboard with their store's average rating and the list of users who rated it, change password, log out |
| **System Administrator** | Log in, view dashboard totals (total users, stores, ratings), create users of any role and stores, filter/sort user and store listings, view aggregate rating for store owners, log out |

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Axios |
| **Backend** | Node.js, Express, TypeScript |
| **Validation** | Zod |
| **Auth** | JWT (`Authorization: Bearer <token>`), bcrypt password hashing |
| **Database** | PostgreSQL via Prisma ORM (`@prisma/adapter-pg`) |
| **Hosting** | Railway (frontend + backend), PostgreSQL (e.g. Supabase / Railway Postgres) |

---

## Repository Layout

```
ReviewSphere/
├── backend/                 # Express API
│   ├── prisma/
│   │   └── schema.prisma    # Users, stores, ratings + constraints
│   ├── prisma.config.ts     # Prisma CLI datasource config
│   └── src/
│       ├── app.ts           # Express app, CORS, JSON, error handler
│       ├── server.ts        # Entry point
│       ├── config/          # env + Prisma client setup
│       ├── middleware/      # auth (JWT + role guard) middleware
│       ├── modules/         # auth, admin, user, stores, ratings, owner
│       └── routes/          # route aggregator
├── frontend/                # Next.js app
│   ├── app/                 # login, signup, role dashboards, settings
│   ├── components/
│   ├── contexts/            # auth context
│   └── lib/                 # API client, error handling, types
└── README.md
```

---

## Architecture

```mermaid
flowchart LR
  subgraph client [ReviewSphere Web]
    NextApp[Next.js Frontend]
  end
  subgraph api [Backend]
    Express[Express API]
    JWT[JWT + Role Middleware]
    Prisma[Prisma Client]
  end
  subgraph data [Data]
    PG[(PostgreSQL)]
  end
  NextApp -->|HTTPS JSON /api| Express
  Express --> JWT
  JWT --> Prisma
  Prisma --> PG
```

---

## Database Model

- **users** — `id, name, email (unique), password (bcrypt hash), address, role`. Role is one of `ADMIN`, `USER`, `STORE_OWNER`.
- **stores** — `id, name, email, address, ownerId (→ users, nullable)`.
- **ratings** — `id, userId, storeId, rating (1–5), createdAt, updatedAt`. Unique constraint on `(userId, storeId)` — each user can rate a given store at most once; subsequent submissions update the existing rating instead of creating a duplicate.

Cascade delete is configured on `ratings` (removing a user or store removes their associated ratings).

---

## API Overview

Base URL: `/api`

| Area | Endpoint | Access |
|------|----------|--------|
| Auth | `POST /auth/signup` | Public — always creates a `USER` |
| Auth | `POST /auth/login` | Public |
| Profile | `PUT /user/password` | User, Store Owner |
| Stores | `GET /stores` | User — search/browse with own submitted rating |
| Ratings | `POST /ratings` | User — submit a new rating |
| Ratings | `PUT /ratings/:id` | User — update an existing rating |
| Admin | `GET /admin/dashboard` | Admin — total users, stores, ratings |
| Admin | `POST /admin/users` | Admin — create a user of any role |
| Admin | `POST /admin/stores` | Admin — create a store |
| Admin | `GET /admin/users` | Admin — filterable/sortable user list |
| Admin | `GET /admin/stores` | Admin — filterable/sortable store list |
| Owner | `GET /owner/dashboard` | Store Owner — average rating summary |
| Owner | `GET /owner/ratings` | Store Owner — list of users who rated their store |

All protected routes are guarded by JWT authentication plus role-based middleware (`requireAuth`, `requireRole`). Input validation is handled with Zod on the backend regardless of client-side checks.

---

## Getting Started Locally

### Prerequisites
- Node.js 20+
- npm (or pnpm/yarn with equivalent commands)
- A PostgreSQL database (local or hosted, e.g. Supabase)

### Backend setup

```bash
cd backend
npm install
```

1. Create a `.env` file with:
   ```env
   DATABASE_URL=<your-postgres-connection-string>
   DIRECT_URL=<direct-connection-string>   # needed for prisma migrate when using a pooled connection (e.g. Supabase)
   JWT_SECRET=<a-strong-random-secret>
   PORT=5000
   ```
2. Generate the Prisma client and run migrations:
   ```bash
   npm run prisma:generate
   npx prisma migrate dev --name init
   ```
3. Start the API:
   ```bash
   npm run dev
   ```
   Runs at `http://localhost:5000/api`. Health check: `GET http://localhost:5000/api/health`.

### Frontend setup

```bash
cd frontend
npm install
```

1. Create `frontend/.env.local` (see `frontend/local-env.example`):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```
   The URL must include the `/api` prefix so it matches the backend mount point.
2. Start the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

### Creating the first Administrator

Public sign-up only creates `USER` accounts. An `ADMIN` (and `STORE_OWNER`) account must exist before those roles can log in. Typical options:

1. Insert an admin user directly in the database with a bcrypt-hashed password, or
2. Use a one-off seed script / SQL (not committed here), or
3. Once one admin session exists, use **Administrator → Add user** in the UI to create further `ADMIN` / `STORE_OWNER` accounts.

---

## Validation Rules

| Field | Rule |
|-------|------|
| Name | 20–60 characters |
| Address | Max 400 characters |
| Password | 8–16 characters, at least one uppercase letter and one special character |
| Email | Standard email format |
| Rating | Integer, 1–5 |

---

## Production Notes

- `JWT_SECRET` and database credentials are never committed — set them as environment variables on the hosting platform (Railway).
- CORS is explicitly restricted to known frontend origins in `backend/src/app.ts`.
- Both services are deployed independently on Railway; the frontend's `NEXT_PUBLIC_API_URL` points at the live backend URL above.
- Use `npm run build` in both `backend` and `frontend` for production builds; run `node dist/server.js` and `next start` respectively.

---

## Name

**ReviewSphere** — a single place for users to leave opinions and for businesses to see how they are perceived.

---

## License

Submitted as part of the Roxiler Systems Full Stack Trainee application process.