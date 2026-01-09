"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const sequelize_1 = require("@nestjs/sequelize");
const cache_manager_1 = require("@nestjs/cache-manager");
const cache_manager_redis_yet_1 = require("cache-manager-redis-yet");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const users_module_1 = require("./users/users.module");
const auth_module_1 = require("./auth/auth.module");
const notes_module_1 = require("./notes/notes.module");
const health_module_1 = require("./health/health.module");
const metrics_module_1 = require("./metrics/metrics.module");
const user_model_1 = require("./users/user.model");
const note_model_1 = require("./notes/note.model");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: '.env',
            }),
            cache_manager_1.CacheModule.registerAsync({
                isGlobal: true,
                useFactory: async (config) => {
                    const redisUrl = config.get('REDIS_URL') || 'redis://localhost:6379';
                    console.log(`[CACHE CONFIG] Connecting to Redis at: ${redisUrl}`);
                    try {
                        const store = await (0, cache_manager_redis_yet_1.redisStore)({
                            url: redisUrl,
                            keyPrefix: 'quicknotes:',
                            ttl: 300000,
                        });
                        await store.client.ping();
                        console.log(`[CACHE CONFIG] ✅ Redis connection successful!`);
                        console.log(`[CACHE CONFIG] Store name: ${store.name}`);
                        global.redisStore = store;
                        return { store };
                    }
                    catch (error) {
                        console.error(`[CACHE CONFIG] ❌ Redis setup failed:`, error);
                        console.error(`[CACHE CONFIG] Error details:`, error.message);
                        throw error;
                    }
                },
                inject: [config_1.ConfigService],
            }),
            sequelize_1.SequelizeModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    dialect: 'postgres',
                    host: config.get('DATABASE_HOST') ?? 'localhost',
                    port: Number(config.get('DATABASE_PORT') ?? 5432),
                    username: config.get('DATABASE_USER') ?? 'postgres',
                    password: config.get('DATABASE_PASS') ?? 'postgres123',
                    database: config.get('DATABASE_NAME') ?? 'quicknotes',
                    autoLoadModels: true,
                    synchronize: true,
                    models: [user_model_1.User, note_model_1.Note],
                    logging: false,
                }),
            }),
            users_module_1.UsersModule,
            auth_module_1.AuthModule,
            notes_module_1.NotesModule,
            health_module_1.HealthModule,
            metrics_module_1.MetricsModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map