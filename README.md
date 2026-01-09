# QuickNotes - Mini SaaS App

Backend: NestJS + Sequelize v6 + PostgreSQL + Redis. Frontend TBD. Docker Compose runs Postgres, Redis, two API instances, and NGINX load balancer.

## How to run (Docker)
```bash
docker-compose up -d --build
```
Services:
- Web + API via NGINX: http://localhost:3000 (frontend served by NGINX, `/api` proxied to 2 API instances)
- pgAdmin: http://localhost:5050 (admin@quicknotes.com / admin123)
- Postgres exposed on host 5433 (db name `quicknotes`, user `postgres`, pass `postgres123`)

Stop everything:
```bash
docker-compose down
```

## How to run backend locally
**Note**: You need Redis and PostgreSQL running. Either use Docker for those services or install them locally.

**Quick start:**
```bash
# Start infrastructure services
docker-compose up -d postgres redis pgadmin

# Run backend locally (hot reload)
cd backend
cp .env.example .env
# Edit .env if needed (ports, credentials)
npm install
npm run start:dev
```
API runs on http://localhost:3000.

**📖 For detailed development instructions, see [DEV_NOTES.md](DEV_NOTES.md)**

**Quick test**: Run `./test-api.sh` from the project root to test all endpoints.

## Env vars (backend)
- PORT=3000
- DATABASE_HOST=localhost (or `postgres` in Docker)
- DATABASE_PORT=5433 (host) / 5432 (container)
- DATABASE_USER=postgres
- DATABASE_PASS=postgres123
- DATABASE_NAME=quicknotes
- REDIS_URL=redis://localhost:6379 (or `redis://redis:6379` in Docker)
- JWT_SECRET=supersecretjwt
- JWT_EXPIRES_IN=1h

## API routes (summary)
- `POST /auth/register` — email, password, optional name → JWT
- `POST /auth/login` — email, password → JWT
- `GET /notes` — list user notes (JWT)
- `POST /notes` — create note `{title, content, tags?}` (JWT)
- `PUT /notes/:id` — update fields (JWT)
- `DELETE /notes/:id` — remove (JWT)
- `GET /notes/search?tags=tag1,tag2` — filter with Redis cache (JWT)
- `GET /health` — app/db/redis status
- `GET /metrics` — Prometheus metrics

## Frontend (Vite + React)
- Location: `frontend/`
- Env: copy `.env.example` to `.env` (or `.env.local`) and set `VITE_API_URL=/api` (default works behind the compose nginx).
- Run locally:
  ```bash
  cd frontend
  npm install
  npm run dev
  ```
- Features: login/register, dashboard to list/create/edit/delete notes, filter by tags (uses `/notes/search`), JWT stored in `localStorage`.

## PostgreSQL quick access
- Shell: `docker exec -it quicknotes-postgres psql -U postgres -d quicknotes`
- pgAdmin new server:
  - Name: QuickNotes DB
  - Host: postgres
  - Port: 5432
  - Username: postgres
  - Password: postgres123


### Browser Client (pgAdmin)
1. Open http://localhost:5050
2. Login:
   - Email: `admin@quicknotes.com`
   - Password: `admin123`