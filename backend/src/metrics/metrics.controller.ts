// Metrics controller: Prometheus scrape target at /metrics.
import { Controller, Get, Header } from '@nestjs/common';
import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @Header('Content-Type', 'text/plain')
  async metrics() {
    return this.metricsService.getMetrics();
  }
}
