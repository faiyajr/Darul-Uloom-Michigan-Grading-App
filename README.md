# Darul Uloom Michigan – Management System

**Live app: https://darul-uloom-michigan-grading-app.vercel.app**

A web platform for managing a madrasa: user accounts, classes, assignments,
grades, attendance, and internal messaging — with role-based access for admins,
teachers, students, and parents.

---

## Using the app

Open the link above and log in. There is **no public sign-up** — an admin
creates every account, then shares the login details with each person.

### Demo accounts (for testing only — change before real use)
Password for all four is `password123`:

- `admin@darululoom.edu` — Admin
- `teacher@darululoom.edu` — Teacher
- `student@darululoom.edu` — Student
- `parent@darululoom.edu` — Parent

### What each role can do
- **Admin** — full access: create and manage users, classes, and enrollments.
- **Teacher** — create assignments, grade, and take attendance for their classes.
- **Student** — view their own grades and attendance.
- **Parent** — view their linked child's information.

### First things to do as an admin
1. Log in as the demo admin.
2. Go to the **Admin** tab and create a real admin account for yourself
   (real email, strong password). Create a second admin too, as a backup.
3. Create teachers, students, and parents; link students to parents if needed.
4. Create classes and assign teachers; enroll students into classes.
5. Change or delete the demo accounts so the public `password123` logins no
   longer work.

### Day-to-day flow
- **Assignments** page — create an assignment for a class, then grade the whole
  roster on one screen.
- **Grades** page — a read-only gradebook to view scores, stats, and a chart.
- **Class Details** — view a class roster and take attendance.

> Note: the live site runs on a free server tier that "sleeps" after ~15 minutes
> of inactivity. The first visit after a quiet period can take up to ~50 seconds
> to wake up — this is normal, not an error. Subsequent visits are instant.

---

## How it's built

A three-part full-stack app, each part deployed separately:

| Part | Tech | Hosted on |
|------|------|-----------|
| Frontend | React 18 + TypeScript | Vercel |
| Backend | Node.js + Express + TypeScript | Render |
| Database | PostgreSQL | Neon |

The browser (frontend) talks to the API (backend) over HTTP; the backend is the
only part that touches the database and enforces all permission rules.
Passwords are hashed with bcrypt; logins use JWT tokens.

### Project structure
```
backend/    Express API in TypeScript (src/ -> compiled to dist/)
  src/
    config/        database connection
    controllers/   request handlers (auth, users, classes, assignments,
                   grades, attendance, messages)
    middleware/    auth (login + role checks)
    routes/        URL -> controller mapping
    types/         shared data types
frontend/   React app
  src/
    pages/         Login, Dashboard, ClassDetails, Grades, Assignments, Admin
    components/    Navbar
    context/       AuthContext (who is logged in)
    services/      api.ts (all backend calls)
    styles/        CSS
    types.ts       shared data types
database/   schema.sql (all tables, indexes, and demo data)
```

---

## Running it locally (for development)

### Prerequisites
- Node.js v16+
- PostgreSQL v13+

### 1. Database
```
createdb -U postgres darul_uloom
psql -U postgres -d darul_uloom -f database/schema.sql
```

### 2. Backend
```
cd backend
npm install
cp .env.example .env      # then edit .env (see below)
npm run dev               # http://localhost:5000
```
Edit `backend/.env`:
- `DB_USER`, `DB_PASSWORD` — your local PostgreSQL credentials
- `DB_NAME` — `darul_uloom`
- `JWT_SECRET` — any long random string
- `CORS_ORIGIN` — `http://localhost:3000`

Check it: open http://localhost:5000/api/health → `{"status":"ok"}`.

### 3. Frontend
```
cd frontend
npm install
npm start                 # http://localhost:3000
```
`frontend/.env` should have `REACT_APP_API_URL=http://localhost:5000/api`.

---

## How it's deployed (reference)

Three pieces, wired together by environment variables:

1. **Database (Neon)** — create a Postgres instance, then load the schema once:
   `psql "<neon-connection-string>" -f database/schema.sql`
2. **Backend (Render)** — Web Service, Root Directory `backend`,
   Build `npm install && npm run build`, Start `npm start`. Env vars: the Neon
   `DB_*` values, `PGSSLMODE=require`, a fresh `JWT_SECRET`, `JWT_EXPIRE=7d`,
   and `CORS_ORIGIN` = the Vercel URL.
3. **Frontend (Vercel)** — Root Directory `frontend`, env var
   `REACT_APP_API_URL` = the Render URL + `/api`.

The most common deploy issue is a **CORS error** (site loads but login fails):
the backend's `CORS_ORIGIN` must exactly match the frontend URL
(`https://darul-uloom-michigan-grading-app.vercel.app`, no trailing slash).

---

## Security notes
- Change all demo passwords and use a fresh `JWT_SECRET` in production.
- Never commit `.env` files (already excluded via `.gitignore`).
- Deleting a user is permanent and also removes their grades, attendance, and
  enrollments (database cascade).
