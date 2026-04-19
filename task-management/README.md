# Jira-like Multi-tenant Task Management

React + Express + Postgres app with multi-tenant org isolation, RBAC, Jira-like projects/issues/boards, JWT auth, and Docker local environment.

## Run with Docker (recommended)

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Postgres: `localhost:5432` (user/pass `postgres`/`postgres`)

The backend container runs migrations automatically on startup.

## Run locally (without Docker)

1. Start Postgres and create DB `taskmanagement`.
2. Copy env:

```bash
cp .env.example backend/.env
```

3. Backend:

```bash
cd backend
npm install
node src/config/migrate.js
npm run dev
```

4. Frontend:

```bash
cd frontend
npm install
npm run dev
```

## App navigation (current)
- `/projects`: list + create projects (org admin)
- `/projects/:projectKey/backlog`: create issues + backlog list
- `/projects/:projectKey/board`: board columns + basic status transitions
- `/browse/:issueKey`: issue view with comments + activity
- `/search`: JQL-like subset search

