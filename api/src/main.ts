import cluster from 'cluster'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import { json, urlencoded } from 'express'
import { Server } from 'http'
import { cpus } from 'os'

import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'

import { AppModule } from '@/infra/app.module'
import { HttpExceptionFilter } from '@/infra/utils'

import { Env } from './envs'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)
  const cfgSvc = app.get<ConfigService>(ConfigService)

  app.useGlobalFilters(new HttpExceptionFilter())

  app.use(
    cors({ credentials: true, origin: cfgSvc.get<string>(Env.CORS_ORIGIN) }),
  )
  app.use(cookieParser())
  app.use(json({ limit: '50mb' }))
  app.use(urlencoded({ extended: true, limit: '50mb' }))

  const server: Server = app.getHttpServer()
  server.keepAliveTimeout = 900000

  const port: number = cfgSvc.get<number>(Env.HTTP_PORT) ?? 8080
  await app.listen(port, () => {
    console.log(`Server is running on port: ${port}`)
  })
}

if (process.env.NODE_ENV !== 'local' && cluster.isPrimary) {
  const cpuUnits = cpus().length
  for (let i = 0; i < cpuUnits; i++) {
    cluster.fork()
  }

  cluster.on('SIGTERM', (worker, code, signal): void => {
    console.log(
      `Worker: ${worker.process.pid} exited with code: ${code} and signal: ${signal}`,
    )
  })
} else {
  bootstrap()
}
