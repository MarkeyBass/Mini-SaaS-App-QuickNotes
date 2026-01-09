// Health module: exposes /health endpoint for app/db/redis checks.
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { SequelizeModule } from '@nestjs/sequelize';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule, SequelizeModule.forFeature([])],
  controllers: [HealthController],
})
export class HealthModule {}
