# QuickNotes Architecture

## Overview

QuickNotes is a mini SaaS application built with a modern microservices architecture, featuring:
- **Backend**: NestJS (Node.js) API with JWT authentication
- **Database**: PostgreSQL for persistent data storage
- **Cache**: Redis for query result caching
- **Load Balancer**: NGINX routing traffic across multiple API instances
- **Containerization**: Docker Compose orchestrating all services

---

## System Architecture

```
┌─────────────┐
│   Client    │
│  (Postman/  │
│   Browser)  │
└──────┬──────┘
       │
       │ HTTP
       ▼
┌─────────────────────────────────┐
│  NGINX Load Balancer            │
│  (Port 3000 → API instances)    │
└────────┬────────────────────────┘
         │
         ├──────────┬──────────────┐
         │          │              │
         ▼          ▼              ▼
    ┌────────┐ ┌────────┐    ┌────────┐
    │ API 1  │ │ API 2  │    │ API N  │
    │:3000   │ │:3000   │    │:3000   │
    └───┬─┬──┘ └───┬─┬──┘    └───┬─┬──┘
        │ │        │ │            │ │
        │ └────────┼─┼────────────┘ │
        │          │ │               │
        │          │ └───────────────┤
        │          │                 │
        ▼          ▼                 ▼
  ┌──────────┐  ┌─────────┐   ┌──────────┐
  │PostgreSQL│  │  Redis  │   │Prometheus│
  │  :5432   │  │  :6379  │   │ /metrics │
  └──────────┘  └─────────┘   └──────────┘
```

---

## Database Architecture: PostgreSQL

### Connection Configuration

**Location**: `backend/src/app.module.ts`

```typescript
SequelizeModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    dialect: 'postgres',
    host: config.get<string>('DATABASE_HOST') ?? 'localhost',
    port: Number(config.get<number>('DATABASE_PORT') ?? 5432),
    username: config.get<string>('DATABASE_USER') ?? 'postgres',
    password: config.get<string>('DATABASE_PASS') ?? 'postgres123',
    database: config.get<string>('DATABASE_NAME') ?? 'quicknotes',
    autoLoadModels: true,
    synchronize: true, // Auto-creates tables from models
    models: [User, Note],
    logging: false,
  }),
})
```

### Data Models

#### Users Table
```typescript
@Table({ tableName: 'users', timestamps: true })
export class User extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  id: number;

  @Unique
  @Column(DataType.STRING)
  email: string;

  @Column(DataType.STRING)
  password: string; // bcrypt hashed

  @HasMany(() => Note)
  notes: Note[];
}
```

#### Notes Table
```typescript
@Table({ tableName: 'notes', timestamps: true })
export class Note extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  id: number;

  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  userId: number;

  @Column(DataType.STRING)
  title: string;

  @Column(DataType.TEXT)
  content: string;

  @Column(DataType.ARRAY(DataType.STRING))
  tags: string[]; // PostgreSQL array type

  @BelongsTo(() => User)
  user: User;
}
```

### Environment Variables

```env
DATABASE_HOST=localhost       # or 'postgres' in Docker
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASS=postgres123
DATABASE_NAME=quicknotes
```

### Docker Compose Configuration

```yaml
postgres:
  image: postgres:15-alpine
  container_name: quicknotes-postgres
  ports:
    - "5433:5432"  # Host:Container (avoid conflict with local PostgreSQL)
  environment:
    POSTGRES_USER: postgres
    POSTGRES_PASSWORD: postgres123
    POSTGRES_DB: quicknotes
  volumes:
    - postgres_data:/var/lib/postgresql/data
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U postgres"]
    interval: 10s
    timeout: 5s
    retries: 5
```

### Key Design Decisions

1. **Sequelize ORM**: Provides type-safe models with TypeScript decorators
2. **Auto-sync Models**: `synchronize: true` creates/updates tables automatically (dev convenience)
3. **Array Type for Tags**: PostgreSQL's native array type enables efficient tag queries using `Op.contains`
4. **Timestamps**: Automatic `createdAt` and `updatedAt` fields
5. **Foreign Keys**: Enforces referential integrity between Users and Notes

---

## Cache Architecture: Redis

### Connection Configuration

**Location**: `backend/src/app.module.ts`

```typescript
CacheModule.registerAsync({
  isGlobal: true,
  useFactory: async (config: ConfigService) => {
    const redisUrl = config.get<string>('REDIS_URL') || 'redis://localhost:6379';
    
    const store = await redisStore({
      url: redisUrl,
      keyPrefix: 'quicknotes:',
      ttl: 300000, // 5 minutes default TTL (milliseconds)
    });
    
    // Test connection
    await store.client.ping();
    
    // Store globally for direct access in services
    (global as any).redisStore = store;
    
    return { store };
  },
  inject: [ConfigService],
})
```

### Cache Strategy

#### Search Query Caching

**Location**: `backend/src/notes/notes.service.ts`

```typescript
async search(userId: number, tags: string[]): Promise<any[]> {
  const key = `notes-search:${userId}:${tags.sort().join(',')}`;
  const redisKey = `quicknotes:${key}`;
  
  // Try cache first
  const cached = await redisClient.get(redisKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Query database
  const results = await this.noteModel.findAll({ where, order });
  const payload = results.map(note => note.toJSON());
  
  // Cache for 5 minutes
  await redisClient.set(redisKey, JSON.stringify(payload), { EX: 300 });
  
  return payload;
}
```

### Cache Key Design

**Format**: `quicknotes:notes-search:{userId}:{sortedTags}`

**Examples**:
- `quicknotes:notes-search:2:hoby`
- `quicknotes:notes-search:5:dev,work`
- `quicknotes:notes-search:3:` (all notes for user 3)

**Benefits**:
- User-specific: Prevents cache leaks between users
- Tag-sorted: Ensures `tags=dev,work` and `tags=work,dev` hit same cache
- Prefixed: Namespace isolation (`quicknotes:*`)

### Cache Invalidation

**Trigger**: On note update or delete (NOT on create)

```typescript
private async invalidateUserSearchCaches(userId: number) {
  const pattern = `quicknotes:notes-search:${userId}:*`;
  
  // Scan for all cached searches for this user
  const keys: string[] = [];
  for await (const key of redisClient.scanIterator({ 
    MATCH: pattern, 
    COUNT: 100 
  })) {
    keys.push(key);
  }
  
  // Delete all matching keys
  await Promise.all(keys.map(k => redisClient.del(k)));
}
```

**Called from**:
- `update(userId, noteId, dto)` - After updating note
- `remove(userId, noteId)` - After deleting note

**Not called from**:
- `create(userId, dto)` - New notes don't affect existing cached searches

### Environment Variables

```env
REDIS_URL=redis://localhost:6379  # or 'redis://redis:6379' in Docker
```

### Docker Compose Configuration

```yaml
redis:
  image: redis:7-alpine
  container_name: quicknotes-redis
  ports:
    - "6379:6379"
  networks:
    - quicknotes-network
```

### Key Design Decisions

1. **Direct Redis Client Usage**: Bypassed cache-manager's abstraction for reliability
2. **JSON Serialization**: Stores query results as JSON strings
3. **TTL-based Expiration**: 5-minute TTL balances freshness vs. performance
4. **Selective Invalidation**: Only invalidates on data changes, not on reads
5. **SCAN Iterator**: Uses cursor-based iteration (vs. KEYS) for production safety
6. **Key Prefix**: `quicknotes:` namespace prevents collisions in shared Redis

---

## Cache vs. Database Flow

### Read Flow (Search Notes)

```
1. Client → NGINX → API Instance
2. API checks Redis: GET quicknotes:notes-search:2:work
   ├─ HIT → Return cached JSON (< 5ms)
   └─ MISS → Query PostgreSQL
      ├─ Execute: SELECT * FROM notes WHERE userId=2 AND tags @> '{work}'
      ├─ Transform: results.map(note => note.toJSON())
      ├─ Cache: SET quicknotes:notes-search:2:work <JSON> EX 300
      └─ Return results (~20ms first time)
```

### Write Flow (Update Note)

```
1. Client → NGINX → API Instance
2. API updates PostgreSQL:
   ├─ UPDATE notes SET title=?, content=?, tags=? WHERE id=? AND userId=?
3. API invalidates Redis cache:
   ├─ SCAN quicknotes:notes-search:2:*
   ├─ DEL quicknotes:notes-search:2:work
   ├─ DEL quicknotes:notes-search:2:hobby
   └─ (All cached searches for that user are cleared)
4. Next search will be cache MISS → rebuilds cache
```

---

## Connection Pooling

### PostgreSQL Connection Pool

Sequelize automatically manages a connection pool:

```typescript
// Default pool configuration (implicit)
{
  max: 5,      // Maximum connections
  min: 0,      // Minimum connections
  acquire: 60000, // Max time (ms) to get connection
  idle: 10000     // Max idle time before release
}
```

With 2 API instances, total max connections = 2 × 5 = **10 concurrent connections**.

### Redis Connection

Each API instance maintains a single persistent Redis connection:
- `cache-manager-redis-yet` uses `node-redis` client
- Multiplexes commands over single TCP connection
- Auto-reconnects on failure

---

## Performance Characteristics

| Operation | First Request | Cached Request | Speedup |
|-----------|--------------|----------------|---------|
| Search by tag | ~20ms (DB) | ~2ms (Redis) | **10x faster** |
| Create note | ~15ms (DB only) | N/A | - |
| Update note | ~18ms (DB + invalidate) | N/A | - |

### Cache Hit Rate (Expected)

- Users searching repeatedly: **80-90% hit rate**
- After updates: **0% hit rate** (invalidation clears cache)
- 5-minute TTL: Balances freshness vs. performance

---

## Scalability Considerations

### Horizontal Scaling

**Current Setup**: 2 API instances behind NGINX load balancer

**Can scale to N instances**:
- Shared PostgreSQL: Single source of truth
- Shared Redis: Cache visible to all instances
- Stateless APIs: No session affinity needed

### Potential Bottlenecks

1. **PostgreSQL**: Single instance limits write throughput
   - **Solution**: Add read replicas for read-heavy workloads
2. **Redis**: Single instance, no persistence
   - **Solution**: Redis Cluster or Sentinel for HA
3. **NGINX**: Single load balancer
   - **Solution**: HAProxy or cloud load balancer for redundancy

---

## Monitoring & Observability

### Health Checks

- **API**: `GET /health` - Returns Sequelize + cache status
- **PostgreSQL**: `pg_isready` command in Docker healthcheck
- **Redis**: PING command on startup

### Metrics

- **Endpoint**: `GET /metrics` (Prometheus format)
- **Cache Logs**: Console logs track HIT/MISS rates
- **Performance**: Request duration logged per route

---

## Troubleshooting

### Redis Not Caching

**Symptom**: `KEYS quicknotes:*` returns empty array

**Check**:
1. Redis connection: Look for `✅ Redis connection successful!` in startup logs
2. Direct client access: Verify `redisStore.client` is not undefined
3. Key format: Ensure `quicknotes:` prefix is included

**Solution**: Use direct Redis client instead of cache-manager abstraction

### PostgreSQL Connection Issues

**Symptom**: `SequelizeCoreModule initialization failed`

**Check**:
1. Port conflicts: If local PostgreSQL runs on 5432, use 5433 in docker-compose
2. Database exists: Ensure `POSTGRES_DB` matches `DATABASE_NAME`
3. Network: Containers must be on same Docker network

---

## Future Enhancements

1. **Redis Persistence**: Enable RDB snapshots for cache durability
2. **PostgreSQL Replication**: Add read replicas for read scalability
3. **Cache Warming**: Pre-populate popular searches on startup
4. **Cache Stats**: Track hit/miss ratios in `/metrics` endpoint
5. **Distributed Tracing**: Add OpenTelemetry for request flow visibility

---

## References

- [NestJS Cache Manager](https://docs.nestjs.com/techniques/caching)
- [cache-manager-redis-yet](https://github.com/jaredwray/cacheable/tree/main/packages/cache-manager-redis-yet)
- [Sequelize ORM](https://sequelize.org/docs/v6/)
- [PostgreSQL Array Types](https://www.postgresql.org/docs/current/arrays.html)
- [Redis Best Practices](https://redis.io/docs/manual/patterns/)
