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
const SEARCH_CACHE_VERSION = 'v2'; // bump to invalidate old semantics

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
    return `notes-search:${SEARCH_CACHE_VERSION}:${userId}:${tags.sort().join(',')}`;
  }

  async search(userId: number, tags: string[]): Promise<any[]> {
    const normalizedTags = tags.map((t) => t.trim()).filter(Boolean);
    const key = this.cacheKey(userId, normalizedTags);
    const redisKey = `quicknotes:${key}`;
    
    // Get Redis client from global store
    const redisStore = (global as any).redisStore as RedisStore;
    const redisClient = redisStore?.client;
    
    if (redisClient) {
      // Try to get from Redis cache
      console.log(`[CACHE] Checking cache for key: ${key}`);
      try {
        const cached = await redisClient.get(redisKey);
        if (cached) {
          console.log(`[CACHE] ✅ Cache HIT for key: ${key}`);
          return JSON.parse(cached);
        }
      } catch (error) {
        console.error(`[CACHE] Error reading from cache:`, error);
      }
      console.log(`[CACHE] ❌ Cache MISS for key: ${key}`);
    }

    // Query database
    const where: any = { userId };
    if (normalizedTags.length > 0) {
      // Match notes that have ANY of the provided tags (OR semantics)
      where.tags = { [Op.overlap]: normalizedTags };
    }

    const results = await this.noteModel.findAll({
      where,
      order: [['id', 'DESC']],
    });

    const payload = results.map((note) => note.toJSON());
    
    // Cache the results directly in Redis
    if (redisClient) {
      console.log(`[CACHE] Setting cache for key: ${key}, TTL: ${SEARCH_CACHE_TTL_MS / 1000}s`);
      try {
        await redisClient.set(redisKey, JSON.stringify(payload), {
          EX: Math.floor(SEARCH_CACHE_TTL_MS / 1000), // Convert ms to seconds
        });
        console.log(`[CACHE] ✅ Successfully cached ${payload.length} results`);
      } catch (error) {
        console.error(`[CACHE] ❌ Error setting cache:`, error);
      }
    }
    
    return payload;
  }

  private async invalidateUserSearchCaches(userId: number) {
    const pattern = `quicknotes:notes-search:${SEARCH_CACHE_VERSION}:${userId}:*`; // Include prefix!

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
