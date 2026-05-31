# Darul Uloom Michigan – Management System

Full-stack platform for grades, attendance, and messaging.
Stack: **TypeScript** throughout — Node/Express + PostgreSQL backend, React 18 frontend.

The backend compiles from `src/` (TypeScript) to `dist/` (JavaScript) via `tsc`.
The frontend is Create React App with the TypeScript template.

## What you need to install first
1. **Node.js** v16+ — https://nodejs.org (LTS)
2. **PostgreSQL** v13+ — https://www.postgresql.org/download/
3. **Git** (optional) — https://git-scm.com

Verify after installing:
```
node -v
npm -v
psql --version
```

## 1. Database setup
```
createdb darul_uloom
psql darul_uloom < database/schema.sql
```
This creates all tables AND seeds 4 demo accounts (password for all: `password123`):
- admin@darululoom.edu
- teacher@darululoom.edu
- student@darululoom.edu
- parent@darululoom.edu

## 2. Backend setup
```
cd backend
npm install
cp .env.example .env      # then edit .env with your DB credentials
npm run dev               # ts-node + nodemon, runs on http://localhost:5000
```
Edit `.env`: set `DB_USER`, `DB_PASSWORD`, and a long random `JWT_SECRET`.

Backend scripts:
- `npm run dev` – run directly from TypeScript with auto-reload (development)
- `npm run typecheck` – type-check without emitting files
- `npm run build` – compile TypeScript to `dist/`
- `npm start` – run the compiled `dist/server.js` (production)

Test it: open http://localhost:5000/api/health → should return `{"status":"ok"}`.

## 3. Frontend setup (new terminal)
```
cd frontend
npm install
npm start                 # runs on http://localhost:3000
```
The `.env` is already set to point at the backend. Browser opens automatically.
Log in with any demo account above.

## Deploying to production
**Backend** (Render / Railway / a VPS):
- Set all `.env` variables as environment variables in the host.
- Use a managed PostgreSQL instance; run `schema.sql` against it once.
- Build command: `npm run build`. Start command: `npm start` (runs compiled `dist/`).
- Set `CORS_ORIGIN` to your frontend URL.

**Frontend** (Vercel / Netlify):
- Build command: `npm run build`, publish directory: `build`.
- Set env var `REACT_APP_API_URL` to your deployed backend URL + `/api`.

## Admin panel
Log in as an admin to see the **Admin** tab (admins only). From there you can:
- **Create users** of any role (teacher, student, parent, admin); students can be linked to a parent.
- **Create classes** and assign a teacher.
- **Enroll students** into classes.
- **View / delete users.**

There is no public sign-up — the admin creates all accounts. Relevant endpoints
(all admin-only): `GET/POST /api/users`, `DELETE /api/users/:id`, plus the existing
`POST /api/classes` and `POST /api/classes/enroll`.

## Assignments & grading
Teachers/admins create an assignment once per class (name, type, max score, due
date) on the **Assignments** page, then click **Grade** to enter every enrolled
student's score on one roster screen. Scores left blank are skipped, so you can
grade partially and come back. Re-grading updates the existing score.

Key endpoints:
- `POST /api/assignments` – create an assignment
- `GET  /api/assignments/class/:classId` – list (with graded counts)
- `GET  /api/assignments/:id/roster` – students + their current scores
- `POST /api/assignments/:id/grade` – bulk save `{ grades: [{student_id, score, comments}] }`
- `PUT/DELETE /api/assignments/:id` – edit or remove (delete cascades to grades)

## Project layout
- `backend/`  – Express API in TypeScript (`src/` → compiled to `dist/`); controllers, routes, JWT auth middleware, shared `types/`
- `frontend/` – React + TypeScript app (pages, context, axios services, shared `types.ts`)
- `database/` – `schema.sql` (tables + seed data)

## Security note
Change `JWT_SECRET` and all demo passwords before any real use.
