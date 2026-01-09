# Development Notes - QuickNotes

## Quick Start Guide

### Local Development (Recommended)

**Best for:** Active development, debugging, hot reload

#### 1. Start Infrastructure Services (Docker)
```bash
docker-compose up -d postgres redis pgadmin
```

This starts:
- PostgreSQL on `localhost:5433`
- Redis on `localhost:6379`
- pgAdmin on `http://localhost:5050`

#### 2. Setup Backend Environment
```bash
cd backend
cp .env.example .env
# Edit .env if needed (usually works as-is for local dev)
```

#### 3. Install Dependencies
```bash
npm install
```

#### 4. Run Backend Locally (Hot Reload Enabled)
```bash
npm run start:dev
```

The backend will:
- Start on `http://localhost:3000`
- Auto-reload on file changes
- Show detailed error messages
- Connect to Docker services (Postgres, Redis)

#### 5. Test the API
- Health check: `curl http://localhost:3000/health`
- Or use Postman (see `POSTMAN_GUIDE.md`)

#### Stop Infrastructure Services
```bash
docker-compose down
```

---

### Production Setup (Docker Compose)

**Best for:** Testing full stack, deployment simulation, demo

#### Start Everything
```bash
docker-compose up -d --build
```

This starts:
- 2 API instances (load balanced via NGINX)
- PostgreSQL
- Redis
- pgAdmin
- NGINX load balancer on `http://localhost:3000`

#### Check Status
```bash
docker-compose ps
```

All services should show `(healthy)` status.

#### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api1
docker-compose logs -f api2
```

#### Stop Everything
```bash
docker-compose down
```

#### Rebuild After Code Changes
```bash
docker-compose up -d --build api1 api2
```

---

## Development Workflow

### Typical Development Session

1. **Start infrastructure:**
   ```bash
   docker-compose up -d postgres redis pgadmin
   ```

2. **Run backend locally:**
   ```bash
   cd backend
   npm run start:dev
   ```

3. **Make code changes** - NestJS will auto-reload

4. **Test endpoints** using Postman or curl

5. **When done:**
   ```bash
   # Stop backend (Ctrl+C)
   # Stop infrastructure
   docker-compose down
   ```

### Testing Production Build

Before committing/deploying:

1. **Build and test production:**
   ```bash
   docker-compose up -d --build
   ```

2. **Test all endpoints** through load balancer (`http://localhost:3000`)

3. **Verify health checks:**
   ```bash
   curl http://localhost:3000/health
   ```

4. **Check metrics:**
   ```bash
   curl http://localhost:3000/metrics
   ```

---

## Environment Variables

### Local Development (.env in backend/)
```env
PORT=3000
DATABASE_HOST=localhost
DATABASE_PORT=5433
DATABASE_USER=postgres
DATABASE_PASS=postgres123
DATABASE_NAME=quicknotes
REDIS_URL=redis://localhost:6379
JWT_SECRET=supersecretjwt
JWT_EXPIRES_IN=1h
```

### Docker Production (docker-compose.yml)
- Uses service names: `postgres`, `redis`
- Ports: `5432` (container), `6379` (container)
- Same credentials

---

## Common Commands

### Database Access

**PostgreSQL Shell:**
```bash
docker exec -it quicknotes-postgres psql -U postgres -d quicknotes
```

**pgAdmin (Browser):**
- URL: http://localhost:5050
- Email: `admin@quicknotes.com`
- Password: `admin123`
- Server: `postgres:5432` (in Docker) or `localhost:5433` (local)

### Backend Commands

```bash
cd backend

# Development (hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod

# Run tests
npm run test
npm run test:e2e
```

### Docker Commands

```bash
# Start specific services
docker-compose up -d postgres redis

# Rebuild specific service
docker-compose up -d --build api1

# View logs
docker-compose logs -f api1

# Stop all
docker-compose down

# Stop and remove volumes (⚠️ deletes data)
docker-compose down -v
```

---

## Troubleshooting

### Port Already in Use

**PostgreSQL (5433):**
```bash
# Check what's using it
lsof -i :5433
# Or change port in docker-compose.yml
```

**API (3000):**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
# Or change PORT in .env
```

### Database Connection Issues

**Local dev can't connect:**
- Ensure PostgreSQL container is running: `docker-compose ps`
- Check port: Should be `5433` (host) → `5432` (container)
- Verify credentials in `.env`

**Docker services can't connect:**
- Use service names (`postgres`, `redis`) not `localhost`
- Check network: `docker network ls`

### Redis Connection Issues

**Local dev:**
- Ensure Redis container is running
- Check `REDIS_URL` in `.env`: `redis://localhost:6379`

**Docker:**
- Use `redis://redis:6379` in environment variables

### API Not Starting

**Check logs:**
```bash
# Local dev
# Check terminal output

# Docker
docker-compose logs api1
```

**Common issues:**
- Missing `.env` file
- Database not ready (wait a few seconds)
- Port conflicts

---

## File Structure Notes

### Backend Structure
```
backend/
├── src/
│   ├── auth/          # Authentication (register/login)
│   ├── users/         # User model & service
│   ├── notes/         # Notes CRUD & search
│   ├── health/        # Health checks
│   ├── metrics/       # Prometheus metrics
│   └── app.module.ts  # Main module (wires everything)
├── .env               # Local dev config (gitignored)
├── .env.example       # Template
└── Dockerfile         # Production build
```

### Key Files
- `docker-compose.yml` - Production orchestration
- `nginx.conf` - Load balancer config
- `POSTMAN_GUIDE.md` - API testing guide
- `NESTJS_GUIDE.md` - NestJS architecture guide

---

## Development Tips

1. **Use local dev for active coding** - Faster feedback, better errors
2. **Test production build before committing** - Catches Docker issues
3. **Keep `.env` gitignored** - Never commit secrets
4. **Use Postman collections** - Save time testing endpoints
5. **Check logs frequently** - `docker-compose logs -f` is your friend

---

## Performance Notes

### Local Development
- Fastest iteration cycle
- Direct file access
- Better debugging tools

### Docker Production
- Slower rebuilds (but cached layers help)
- Realistic environment
- Tests load balancing

### When to Use What

| Scenario | Use |
|----------|-----|
| Writing new features | Local dev |
| Debugging | Local dev |
| Testing load balancer | Docker |
| Final testing | Docker |
| Demo/presentation | Docker |

---

## Next Steps

1. ✅ Backend API - Complete
2. ⏳ Frontend (React + Vite) - TODO
3. ⏳ Integration testing - TODO

---

## Quick Reference

**Start local dev:**
```bash
docker-compose up -d postgres redis pgadmin
cd backend && npm run start:dev
```

**Start production:**
```bash
docker-compose up -d --build
```

**Test API:**
```bash
curl http://localhost:3000/health
```

**Access database:**
```bash
docker exec -it quicknotes-postgres psql -U postgres -d quicknotes
```
