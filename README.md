# Task Tracking App

A minimal full-stack task tracker built with React, Node.js, and Express.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Auth: JWT
- Password hashing: bcrypt algorithm via `bcryptjs`
- Data store: SQLite via `sql.js` (persisted to `backend/data/tasks.db`)
- Tests: Jest + Supertest (backend)

## Instructions

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm (included with Node)

### 1) Start backend

```bash
cd backend
npm install
npm run dev
```

Backend URL: `http://localhost:3001`

### 2) Start frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`  
Vite proxies `/api` to the backend.

### 3) Run automated tests

```bash
cd backend
npm test
```

## API Overview

Auth:
- `POST /api/auth/register`
- `POST /api/auth/login`

Tasks (authenticated):
- `GET /api/tasks` (supports `status` and `q`)
- `POST /api/tasks`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`

Task response shape:
- `id`, `title`, `description`, `status`, `owner`, `created_at`, `updated_at`

## Design Decisions and Tradeoffs

1. **`sql.js` for SQLite storage**  
   Chosen for zero external DB setup and cross-platform reliability. Tradeoff: write path persists full DB file on each mutation, so this is best for small workloads.

2. **JWT in `localStorage`**  
   Simple for a take-home and keeps auth flow clear. Tradeoff: weaker XSS posture than HTTP-only cookies.

3. **`createApp(db)` app-factory pattern**  
   Enables dependency injection for tests and avoids coupling tests to production DB files.

4. **`bcryptjs` over native `bcrypt`**  
   Avoids native build tool friction on Windows machines. Tradeoff: slower than native `bcrypt`, acceptable at this scale.

5. **Simple UI with plain CSS**  
   Keeps scope focused on correctness and maintainability. Tradeoff: less polished visuals than a component library approach.

## Improvements With More Time

1. **Production database + migrations**  
   Move to PostgreSQL with migration tooling for better concurrency and operational robustness.

2. **Stronger auth/session model**  
   Use refresh-token rotation + HTTP-only cookies to improve security and session UX.

3. **Schema validation + consistent error contract**  
   Add Zod/Joi-based request validation and a centralized error format.

4. **Task list scalability**  
   Add pagination and sorting controls on task listing endpoints.

5. **Broader test coverage**  
   Add frontend component tests and end-to-end tests (e.g., Playwright).
