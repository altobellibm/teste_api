import { HealthCheck, HealthCheckResult } from '@nestjs/terminus'

import { Controller, Get } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { versionInfo } from 'version'

@Controller('healthy')
export class HealthyHandler {
  constructor(private readonly dataSource: DataSource) {}

  @Get('liveness')
  @HealthCheck()
  async runLiveness(): Promise<HealthCheckResult> {
    return {
      status: 'ok',
      details: {
        server: {
          status: 'up',
          version: versionInfo.version,
        },
      },
    }
  }

  @Get('readness')
  @HealthCheck()
  async runReadness(): Promise<HealthCheckResult> {
    const response = {
      status: 'ok',
    } as HealthCheckResult
    const isDbConnected = this.dataSource.isInitialized
    response.details = {
      dataBase: {
        status: isDbConnected ? 'up' : 'down',
      },
    }

    if (!isDbConnected) {
      response.status = 'error'
    }

    return response
  }
}
