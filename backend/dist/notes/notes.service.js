"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotesService = void 0;
const cache_manager_1 = require("@nestjs/cache-manager");
const common_1 = require("@nestjs/common");
const sequelize_1 = require("@nestjs/sequelize");
const sequelize_2 = require("sequelize");
const note_model_1 = require("./note.model");
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
let NotesService = class NotesService {
    noteModel;
    cache;
    constructor(noteModel, cache) {
        this.noteModel = noteModel;
        this.cache = cache;
    }
    async create(userId, dto) {
        return this.noteModel.create({
            userId,
            title: dto.title,
            content: dto.content,
            tags: dto.tags ?? [],
        });
    }
    async findAll(userId) {
        return this.noteModel.findAll({ where: { userId }, order: [['id', 'DESC']] });
    }
    async findOne(userId, id) {
        const note = await this.noteModel.findOne({ where: { id, userId } });
        if (!note) {
            throw new common_1.NotFoundException('Note not found');
        }
        return note;
    }
    async update(userId, id, dto) {
        const note = await this.findOne(userId, id);
        if (dto.title !== undefined)
            note.title = dto.title;
        if (dto.content !== undefined)
            note.content = dto.content;
        if (dto.tags !== undefined)
            note.tags = dto.tags;
        await note.save();
        await this.invalidateUserSearchCaches(userId);
        return note;
    }
    async remove(userId, id) {
        const note = await this.findOne(userId, id);
        await note.destroy();
        await this.invalidateUserSearchCaches(userId);
        return { deleted: true };
    }
    cacheKey(userId, tags) {
        return `notes-search:${userId}:${tags.sort().join(',')}`;
    }
    async search(userId, tags) {
        const normalizedTags = tags.map((t) => t.trim()).filter(Boolean);
        const key = this.cacheKey(userId, normalizedTags);
        console.log(`[CACHE] Checking cache for key: ${key}`);
        const cached = await this.cache.get(key);
        if (cached) {
            console.log(`[CACHE] ✅ Cache HIT for key: ${key}`);
            return cached;
        }
        console.log(`[CACHE] ❌ Cache MISS for key: ${key}`);
        const where = { userId };
        if (normalizedTags.length > 0) {
            where.tags = { [sequelize_2.Op.contains]: normalizedTags };
        }
        const results = await this.noteModel.findAll({
            where,
            order: [['id', 'DESC']],
        });
        const payload = results.map((note) => note.toJSON());
        console.log(`[CACHE] Setting cache for key: ${key}, TTL: ${SEARCH_CACHE_TTL_MS}ms`);
        try {
            const redisStore = global.redisStore;
            console.log(`[CACHE] Got global redisStore:`, !!redisStore);
            if (redisStore && redisStore.client) {
                const redisClient = redisStore.client;
                const ping = await redisClient.ping();
                console.log(`[CACHE] Redis PING: ${ping}`);
                await this.cache.set(key, payload, SEARCH_CACHE_TTL_MS);
                console.log(`[CACHE] ✅ cache.set() completed`);
                const redisKey = `quicknotes:${key}`;
                const existsInRedis = await redisClient.exists(redisKey);
                console.log(`[CACHE] EXISTS check for "${redisKey}": ${existsInRedis}`);
                if (existsInRedis) {
                    const ttl = await redisClient.ttl(redisKey);
                    console.log(`[CACHE] ✅ Key exists in Redis with TTL: ${ttl}s`);
                }
                else {
                    console.error(`[CACHE] ❌ Key NOT in Redis after cache.set()!`);
                    console.log(`[CACHE] Attempting direct Redis SET...`);
                    await redisClient.set(`quicknotes:test-direct`, JSON.stringify({ test: true }), { EX: 300 });
                    console.log(`[CACHE] ✅ Direct Redis SET successful`);
                    const testExists = await redisClient.exists(`quicknotes:test-direct`);
                    console.log(`[CACHE] Test key exists: ${testExists}`);
                }
            }
            else {
                console.error(`[CACHE] ❌ No Redis store available!`);
            }
            console.log(`[CACHE] ✅ Successfully cached ${payload.length} results`);
        }
        catch (error) {
            console.error(`[CACHE] ❌ Error setting cache:`, error);
        }
        return payload;
    }
    async invalidateUserSearchCaches(userId) {
        const pattern = `quicknotes:notes-search:${userId}:*`;
        try {
            const redisStore = global.redisStore;
            const redisClient = redisStore?.client;
            if (!redisClient) {
                console.warn(`[CACHE] ⚠️ Redis client not available for invalidation`);
                return;
            }
            console.log(`[CACHE] Scanning for keys matching pattern: ${pattern}`);
            const keys = [];
            for await (const key of redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
                keys.push(key);
            }
            if (keys.length === 0) {
                console.log(`[CACHE] No cached search entries to invalidate for user ${userId}`);
                return;
            }
            await Promise.all(keys.map((k) => redisClient.del(k)));
            console.log(`[CACHE] ✅ Invalidated ${keys.length} cached search entries for user ${userId}`);
        }
        catch (error) {
            console.error(`[CACHE] ❌ Error invalidating cache for user ${userId}:`, error);
        }
    }
};
exports.NotesService = NotesService;
exports.NotesService = NotesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, sequelize_1.InjectModel)(note_model_1.Note)),
    __param(1, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [Object, Object])
], NotesService);
//# sourceMappingURL=notes.service.js.map