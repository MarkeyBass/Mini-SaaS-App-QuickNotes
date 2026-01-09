// Notes service: handles CRUD and tag-filtered search with Redis cache.
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { Cache } from 'cache-manager';
import { Op } from 'sequelize';
import { Note } from './note.model';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import type { RedisStore } from 'cache-manager-redis-yet';

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Note)
    private readonly noteModel: typeof Note,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async create(userId: number, dto: CreateNoteDto) {
    return this.noteModel.create({
      userId,
      title: dto.title,
      content: dto.content,
      tags: dto.tags ?? [],
    });
  }

  async findAll(userId: number) {
    return this.noteModel.findAll({ where: { userId }, order: [['id', 'DESC']] });
  }

  async findOne(userId: number, id: number) {
    const note = await this.noteModel.findOne({ where: { id, userId } });
    if (!note) {
      throw new NotFoundException('Note not found');
    }
    return note;
  }

  async update(userId: number, id: number, dto: UpdateNoteDto) {
    const note = await this.findOne(userId, id);
    if (dto.title !== undefined) note.title = dto.title;
    if (dto.content !== undefined) note.content = dto.content;
    if (dto.tags !== undefined) note.tags = dto.tags;
    await note.save();
    await this.invalidateUserSearchCaches(userId);
    return note;
  }

  async remove(userId: number, id: number) {
    const note = await this.findOne(userId, id);
    await note.destroy();
    await this.invalidateUserSearchCaches(userId);
    return { deleted: true };
  }

  private cacheKey(userId: number, tags: string[]) {
    return `notes-search:${userId}:${tags.sort().join(',')}`;
  }

  async search(userId: number, tags: string[]): Promise<any[]> {
    const normalizedTags = tags.map((t) => t.trim()).filter(Boolean);
    const key = this.cacheKey(userId, normalizedTags);
    
    console.log(`[CACHE] Checking cache for key: ${key}`);
    const cached = await this.cache.get<Note[]>(key);
    if (cached) {
      console.log(`[CACHE] ✅ Cache HIT for key: ${key}`);
      return cached;
    }
    console.log(`[CACHE] ❌ Cache MISS for key: ${key}`);

    const where: any = { userId };
    if (normalizedTags.length > 0) {
      where.tags = { [Op.contains]: normalizedTags };
    }

    const results = await this.noteModel.findAll({
      where,
      order: [['id', 'DESC']],
    });

    const payload = results.map((note) => note.toJSON());
    console.log(`[CACHE] Setting cache for key: ${key}, TTL: ${SEARCH_CACHE_TTL_MS}ms`);
    try {
      // Try to get the store from global (set in app.module)
      const redisStore = (global as any).redisStore as RedisStore;
      console.log(`[CACHE] Got global redisStore:`, !!redisStore);
      
      if (redisStore && redisStore.client) {
        const redisClient = redisStore.client;
        
        // Check Redis connection before setting
        const ping = await redisClient.ping();
        console.log(`[CACHE] Redis PING: ${ping}`);
        
        // Set via cache-manager
        await this.cache.set(key, payload, SEARCH_CACHE_TTL_MS);
        console.log(`[CACHE] ✅ cache.set() completed`);
        
        // Verify directly in Redis with full key (including prefix)
        const redisKey = `quicknotes:${key}`;
        const existsInRedis = await redisClient.exists(redisKey);
        console.log(`[CACHE] EXISTS check for "${redisKey}": ${existsInRedis}`);
        
        if (existsInRedis) {
          const ttl = await redisClient.ttl(redisKey);
          console.log(`[CACHE] ✅ Key exists in Redis with TTL: ${ttl}s`);
        } else {
          console.error(`[CACHE] ❌ Key NOT in Redis after cache.set()!`);
          // Try setting directly via Redis client as a test
          console.log(`[CACHE] Attempting direct Redis SET...`);
          await redisClient.set(`quicknotes:test-direct`, JSON.stringify({ test: true }), { EX: 300 });
          console.log(`[CACHE] ✅ Direct Redis SET successful`);
          const testExists = await redisClient.exists(`quicknotes:test-direct`);
          console.log(`[CACHE] Test key exists: ${testExists}`);
        }
      } else {
        console.error(`[CACHE] ❌ No Redis store available!`);
      }
      
      console.log(`[CACHE] ✅ Successfully cached ${payload.length} results`);
    } catch (error) {
      console.error(`[CACHE] ❌ Error setting cache:`, error);
    }
    return payload;
  }

  private async invalidateUserSearchCaches(userId: number) {
    const pattern = `quicknotes:notes-search:${userId}:*`; // Include prefix!

    try {
      // Get the store from global (set in app.module)
      const redisStore = (global as any).redisStore as RedisStore;
      const redisClient = redisStore?.client;
      
      if (!redisClient) {
        console.warn(`[CACHE] ⚠️ Redis client not available for invalidation`);
        return;
      }

      console.log(`[CACHE] Scanning for keys matching pattern: ${pattern}`);
      const keys: string[] = [];
      
      // Use SCAN iterator for better performance (node-redis API)
      for await (const key of redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
        keys.push(key);
      }

      if (keys.length === 0) {
        console.log(`[CACHE] No cached search entries to invalidate for user ${userId}`);
        return;
      }

      // Delete keys directly using Redis client (already include prefix)
      await Promise.all(keys.map((k) => redisClient.del(k)));
      console.log(`[CACHE] ✅ Invalidated ${keys.length} cached search entries for user ${userId}`);
    } catch (error) {
      console.error(`[CACHE] ❌ Error invalidating cache for user ${userId}:`, error);
    }
  }
}
