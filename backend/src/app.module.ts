// Root module: wires configuration, database, feature modules, health, and metrics.
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { NotesModule } from './notes/notes.module';
import { HealthModule } from './health/health.module';
import { MetricsModule } from './metrics/metrics.module';
import { User } from './users/user.model';
import { Note } from './notes/note.model';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL') || 'redis://localhost:6379';
        console.log(`[CACHE CONFIG] Connecting to Redis at: ${redisUrl}`);
        
        try {
          // redisStore from cache-manager-redis-yet creates its own redis client
          const store = await redisStore({
            url: redisUrl,
            keyPrefix: 'quicknotes:',
            ttl: 300000, // 5 minutes in milliseconds
          });
          
          // Test connection via the store's client
          await store.client.ping();
          console.log(`[CACHE CONFIG] ✅ Redis connection successful!`);
          console.log(`[CACHE CONFIG] Store name: ${store.name}`);
          
          // Store the store instance globally so services can access it
          (global as any).redisStore = store;
          
          return { store };
        } catch (error) {
          console.error(`[CACHE CONFIG] ❌ Redis setup failed:`, error);
          console.error(`[CACHE CONFIG] Error details:`, error.message);
          throw error;
        }
      },
      inject: [ConfigService],
    }),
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
        synchronize: true, // convenient for the assignment; disable in prod
        models: [User, Note],
        logging: false,
      }),
    }),
    UsersModule,
    AuthModule,
    NotesModule,
    HealthModule,
    MetricsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
