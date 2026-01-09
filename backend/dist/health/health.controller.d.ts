import { ConfigService } from '@nestjs/config';
import { HealthCheckService } from '@nestjs/terminus';
import { Sequelize } from 'sequelize-typescript';
export declare class HealthController {
    private readonly health;
    private readonly sequelize;
    private readonly redis;
    constructor(health: HealthCheckService, sequelize: Sequelize, config: ConfigService);
    check(): Promise<import("@nestjs/terminus").HealthCheckResult>;
}
