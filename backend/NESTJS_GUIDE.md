# QuickNotes Backend – NestJS Guide (for Express devs)

This doc explains how NestJS is used in this project and how to navigate the code. Think of Nest as “structured Express with decorators + DI”.

## Mental model vs Express
- **Controllers ≈ Express routers**: decorators (`@Controller`, `@Get`, `@Post`, etc.) declare routes.
- **Providers/Services ≈ modules you import**: classes marked `@Injectable()` and injected via constructor.
- **Modules ≈ feature bundling**: each feature (auth, notes) has a module that wires controllers + services + DB models.
- **Middleware/guards ≈ Express middleware**: guards (e.g., JWT) run before controllers.
- **Dependency Injection**: no manual require wiring; Nest injects instances for you.

## Request flow
1. Incoming request hits **main.ts** → creates Nest app and enables validation pipes.
2. Nest finds the matching **Controller** method by route decorator.
3. Controller calls its **Service** (business logic).
4. Services use **Sequelize models** to hit Postgres and **cache** to hit Redis.
5. Responses are serialized automatically.

## Project map
- `src/main.ts` — app bootstrap, global validation pipe.
- `src/app.module.ts` — root module registering config, cache (Redis), Sequelize, and feature modules.
- `src/app.controller.ts` / `app.service.ts` — simple welcome.
- `src/auth/` — JWT auth (register/login, bcrypt hashing).
  - `auth.module.ts` — wires JWT and UsersModule.
  - `auth.controller.ts` — `/auth/register`, `/auth/login`.
  - `auth.service.ts` — create user, verify password, issue JWT.
  - `jwt.strategy.ts` — extracts/validates bearer token, sets `req.user`.
  - `jwt-auth.guard.ts` — guard to protect routes.
- `src/users/`
  - `user.model.ts` — Sequelize model for users.
  - `users.module.ts` — registers model.
  - `users.service.ts` — lookups/creates users.
- `src/notes/`
  - `note.model.ts` — Sequelize model for notes (tags array).
  - `notes.controller.ts` — CRUD + search routes under `/notes` (JWT protected).
  - `notes.service.ts` — DB ops + tag-filter search + Redis caching.
  - `dto/*.ts` — DTOs with `class-validator`.
- `src/health/`
  - `health.controller.ts` — `/health` checks app/DB/Redis using terminus.
  - `health.module.ts`
- `src/metrics/`
  - `metrics.controller.ts` — `/metrics` Prometheus endpoint.
  - `metrics.module.ts`, `metrics.service.ts`.

## Key libraries
- `@nestjs/common`, `@nestjs/core` — framework + decorators.
- `@nestjs/config` — env config.
- `@nestjs/sequelize`, `sequelize-typescript`, `pg` — Postgres ORM.
- `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt` — JWT auth.
- `bcrypt` — password hashing.
- `@nestjs/cache-manager`, `cache-manager-redis-yet`, `ioredis` — Redis cache.
- `@nestjs/terminus` — health checks.
- `prom-client` — metrics.
- `class-validator`, `class-transformer` — request DTO validation.

## How to add a new feature (Express mental model)
1. **Model**: create `feature.model.ts` with `@Table`/`@Column` (Sequelize).
2. **Module**: create `feature.module.ts` importing `SequelizeModule.forFeature([Model])`.
3. **Service**: `@Injectable()` class for business logic (DB calls, etc.).
4. **Controller**: `@Controller('feature')` with `@Get`, `@Post`, … methods calling the service.
5. **Wire module**: add the module to `AppModule.imports`.
6. (Optional) Guard/Middleware: add a guard (like `JwtAuthGuard`) to protect routes.

## DTOs and validation
- DTO classes use `class-validator` decorators.
- `main.ts` enables a global `ValidationPipe` (whitelist + forbidNonWhitelisted), so only declared DTO fields are allowed and validated automatically.

## Auth/JWT flow
1. `POST /auth/register` → creates user (hash with bcrypt) → returns JWT.
2. `POST /auth/login` → verify password → returns JWT.
3. Protected routes use `@UseGuards(JwtAuthGuard)`; `req.user` contains `{ userId, email }` from `jwt.strategy.ts`.

## Notes flow (with cache)
- CRUD under `/notes`.
- Tag search: `GET /notes/search?tags=tag1,tag2` uses Redis cache per `userId+tags` for 30s.

## Health & Metrics
- `/health` — verifies DB connection and Redis ping.
- `/metrics` — Prometheus scrape endpoint (default metrics).

## Configuration
- `.env.example` shows required vars; loaded globally by `ConfigModule`.
- Sequelize connects to Postgres using those env vars; `synchronize: true` for dev convenience (disable in prod).
- Cache uses `REDIS_URL` (or host/port).

## Running
- Dev: `npm run start:dev` (hot reload via Nest CLI).
- Prod build: `npm run build && npm run start:prod` (uses compiled `dist`).
- Docker: see root `README.md` for compose with Postgres + Redis + 2x API + NGINX LB.

## If you think in Express terms
- Replace `app.get('/path', handler)` with `@Get('path') handler()`.
- Replace `req/res` with method args: `@Body()`, `@Param()`, `@Query()`, `@Req()`.
- Replace manual wiring with modules/services injected via constructors.
- Replace middleware with guards/interceptors/filters as needed.
