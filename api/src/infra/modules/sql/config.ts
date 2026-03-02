import { Env } from '@/envs'

import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm'

import path from 'path'
import { LogLevel } from 'typeorm'

@Injectable()
export default class SQLConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      host: this.configService.get<string>(Env.PG_HOST),
      port: this.configService.get<number>(Env.PG_PORT),
      database: this.configService.get<string>(Env.PG_DB_NAME),
      username: this.configService.get<string>(Env.PG_USER),
      password: this.configService.get<string>(Env.PG_USER_PASS),
      entities: [path.resolve(`${__dirname}/**/**{.entity,.view}{.ts,.js}`)],
      synchronize: false,
      ssl: {
        rejectUnauthorized: false,
      },
      logging:
        this.configService.get<boolean | 'all' | LogLevel[]>(Env.PG_LOG_SQL) ??
        false,
      extra: {
        min: 5,
        max: 15,
        idleTimeoutMillis: 30000,
      },
      cache: {
        duration: 10,
      },
    }
  }
}
