// Health controller: returns service/db/redis readiness.
import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { Sequelize } from 'sequelize-typescript';
import Redis from 'ioredis';

@Controller('health')
export class HealthController {
  private readonly redis: Redis;

  constructor(
    private readonly health: HealthCheckService,
    private readonly sequelize: Sequelize,
    config: ConfigService,
  ) {
    this.redis = new Redis(config.get<string>('REDIS_URL') ?? 'redis://localhost:6379');
  }

  @Get()
  @HealthCheck()
  async check() {
    return this.health.check([
      async () => {
        await this.sequelize.authenticate();
        return { database: { status: 'up' } };
      },
      async () => {
        await this.redis.ping();
        return { redis: { status: 'up' } };
      },
    ]);
  }
}
