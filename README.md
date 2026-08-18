# ReviewSphere

ReviewSphere is a full-stack, role-based store rating platform built for the Roxiler Systems Full Stack Trainee coding challenge. A single authenticated login system serves three roles — Normal User, Store Owner, and System Administrator — each with a distinct set of permissions and views.

**Live Demo**
- Frontend: https://happy-love-production-fa49.up.railway.app/
- Backend API: https://reviewsphere-production-8d53.up.railway.app/api/health

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Data Model](#data-model)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Design Decisions](#design-decisions)
- [Deployment](#deployment)
- [License](#license)

---

## Features

### Normal User
- Register and log in
- Browse and search the full store directory (by name, by address)
- Submit a rating (1–5) for any store
- Edit a previously submitted rating
- Update account password
- Log out

### Store Owner
- Log in (accounts are provisioned by an Administrator, not self-registered)
- View a dashboard showing their store's average rating
- View the list of users who have rated their store
- Update account password
- Log out

### System Administrator
- Log in
- View platform-wide dashboard metrics: total users, total stores, total ratings
- Create new users of any role (Normal User, Store Owner, Administrator)
- Create new stores (with an associated Store Owner account)
- View and filter the full user list (by name, email, address, role)
- View and filter the full store list (by name, email, address)
- Sort listings by key fields in ascending or descending order

---

## Tech Stack

**Frontend**
- Next.js (App Router)
- React + TypeScript
- Tailwind CSS
- Axios for API communication

**Backend**
- Node.js + Express
- TypeScript
- Zod for request validation

**Data & Auth**
- PostgreSQL, accessed via Prisma ORM (`@prisma/adapter-pg`)
- JWT-based authentication (`Authorization: Bearer <token>`)
- bcrypt for password hashing

**Infrastructure**
- Railway (frontend and backend, deployed as separate services)
- Managed PostgreSQL (e.g. Supabase)

---

## Architecture

```
┌─────────────────────┐        HTTPS / JSON        ┌──────────────────────┐
│   Next.js Frontend   │ ──────────────────────────▶ │     Express API      │
│  (React + Tailwind)  │ ◀────────────────────────── │                      │
└─────────────────────┘                              │  Auth middleware     │
                                                       │  (JWT + role guard)  │
                                                       │          │            │
                                                       │          ▼            │
                                                       │   Route modules       │
                                                       │  auth / admin / user  │
                                                       │  stores / ratings /   │
                                                       │  owner                │
                                                       │          │            │
                                                       │          ▼            │
                                                       │    Prisma Client       │
                                                       └──────────┬────────────┘
                                                                  │
                                                                  ▼
                                                       ┌──────────────────────┐
                                                       │     PostgreSQL        │
                                                       └──────────────────────┘
```

Every incoming request to a protected route passes through two middleware layers before reaching a controller: `requireAuth` (validates the JWT and attaches the user to the request) and `requireRole` (checks the attached user's role against the route's allowed roles). Controllers stay focused on business logic; auth and authorization are handled once, centrally.

---

## Repository Structure

```
ReviewSphere/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── prisma.config.ts
│   └── src/
│       ├── app.ts              # Express app: CORS, JSON body parsing, error handler
│       ├── server.ts           # Entry point, DB connection, graceful shutdown
│       ├── config/             # Environment config, Prisma client instance
│       ├── middleware/         # requireAuth, requireRole
│       ├── modules/
│       │   ├── auth/           # signup, login
│       │   ├── admin/          # user/store management, dashboard
│       │   ├── user/           # password change
│       │   ├── stores/         # store browsing for normal users
│       │   ├── ratings/        # submit/update ratings
│       │   └── owner/          # store owner dashboard
│       └── routes/             # central route aggregator
│
├── frontend/
│   ├── app/                    # login, signup, role-specific dashboards, settings
│   ├── components/
│   ├── contexts/               # authentication context
│   └── lib/                    # API client, shared types, error utilities
│
└── README.md
```

---

## Data Model

| Table | Key Fields | Notes |
|---|---|---|
| `users` | `id`, `name`, `email` (unique), `password` (bcrypt hash), `address`, `role` | `role` is one of `ADMIN`, `USER`, `STORE_OWNER` |
| `stores` | `id`, `name`, `email`, `address`, `ownerId` (→ `users`) | Linked to the account created for the Store Owner |
| `ratings` | `id`, `userId`, `storeId`, `rating` (1–5), `createdAt`, `updatedAt` | Unique constraint on `(userId, storeId)` |

The unique constraint on `ratings.(userId, storeId)` is enforced at the database level and is what allows rating submission to be implemented as a single upsert — a user can never end up with two rating rows for the same store, even under concurrent requests. Deleting a user or store cascades to their associated ratings.

---

## API Reference

Base URL: `/api`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Service health check |
| POST | `/auth/signup` | Public | Register a Normal User account |
| POST | `/auth/login` | Public | Authenticate and receive a JWT |
| PUT | `/user/password` | User, Store Owner | Change account password |
| GET | `/stores` | User | List/search stores, including the caller's own rating for each |
| POST | `/ratings` | User | Submit a new rating |
| PUT | `/ratings/:id` | User | Update an existing rating |
| GET | `/admin/dashboard` | Admin | Platform totals (users, stores, ratings) |
| POST | `/admin/users` | Admin | Create a user of any role |
| POST | `/admin/stores` | Admin | Create a store and its owner account |
| GET | `/admin/users` | Admin | List users, with filtering and sorting |
| GET | `/admin/stores` | Admin | List stores, with filtering and sorting |
| GET | `/owner/dashboard` | Store Owner | Average rating for the owner's store |
| GET | `/owner/ratings` | Store Owner | List of users who rated the owner's store |

All input validation (field lengths, password complexity, email format, rating range) is enforced server-side with Zod, independent of any client-side hints shown in the UI.

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm (or pnpm/yarn with equivalent commands)
- A PostgreSQL database (local or hosted, e.g. Supabase)

### 1. Clone and install

```bash
git clone <this-repo>
cd ReviewSphere
```

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env` (see [Environment Variables](#environment-variables)), then:

```bash
npm run prisma:generate
npx prisma migrate dev --name init
npm run dev
```

The API runs at `http://localhost:5000/api`. Confirm it's up: `GET http://localhost:5000/api/health`.

### 3. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local` (see [Environment Variables](#environment-variables)), then:

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Creating the first Administrator

Public sign-up only creates `USER` accounts by design — there is no public route for `ADMIN` or `STORE_OWNER`. To create the first administrator:

1. Insert a user directly into the database with a bcrypt-hashed password and `role = ADMIN`, or
2. Run a one-off seed script, or
3. Once one admin session exists, use **Administrator → Add User** in the UI to create further admin or store owner accounts.

---

## Environment Variables

**`backend/.env`**
```env
DATABASE_URL=<postgres-connection-string>
DIRECT_URL=<direct-connection-string>   # required for prisma migrate if DATABASE_URL is a pooled connection (e.g. Supabase)
JWT_SECRET=<a-strong-random-secret>
PORT=5000
```

**`frontend/.env.local`**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```
The URL must include the `/api` prefix to match the backend's mount point.

---

## Design Decisions

A few implementation choices that go beyond the literal spec, worth understanding for review:

- **Rating uniqueness enforced at the schema level.** The `(userId, storeId)` unique constraint means "submit or update a rating" is a single upsert operation rather than a check-then-write, and it's impossible to create duplicate ratings even under race conditions.
- **Average rating is computed on read, not stored redundantly.** There is no cached `averageRating` column — it's calculated from the `ratings` table whenever requested, avoiding any risk of a stale value after a rating changes.
- **Store Owner accounts are provisioned only by Admins.** There is no public signup path for that role, matching how the spec describes account creation and avoiding the abuse case of arbitrary users self-assigning elevated roles.
- **Validation is duplicated by design, not by accident.** The frontend shows inline hints for password/name/address rules, but the backend re-validates everything independently with Zod — the UI hint is a convenience, the server check is the actual gate.

---

## Deployment

Both services are deployed independently on Railway.

```bash
# Backend
npm run build      # prisma generate + tsc
node dist/server.js

# Frontend
npm run build      # next build
npm run start       # next start
```

- Set all environment variables above as service-level variables on Railway (never commit `.env` / `.env.local`).
- `backend/src/app.ts` restricts CORS to a known allow-list of origins — ensure your deployed frontend URL is included.

---

## License

Submitted as part of the Roxiler Systems Full Stack Trainee application process.