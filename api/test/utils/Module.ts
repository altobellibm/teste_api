import { AppModuleMetadata } from '@/infra/app.module'
import { TestingModule as NestTestingModule, Test } from '@nestjs/testing'
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql'
import shell from 'shelljs'

export interface TestingModule {
  module: NestTestingModule
  killContainers: (...args: any[]) => Promise<void>
  get: <T>(input: new (...args: any[]) => T) => T
}

export async function getTestingModule(): Promise<TestingModule> {
  const container = await createPostgresContainer()
  const module = await Test.createTestingModule(AppModuleMetadata).compile()
  return {
    module,
    killContainers: async () => {
      await container.stop()
    },
    get: <T>(input: new (...args: any[]) => T): T => {
      return module.get<T>(input)
    },
  } as TestingModule
}

async function createPostgresContainer(): Promise<StartedPostgreSqlContainer> {
  const container = await new PostgreSqlContainer()
    .withDatabase(process.env.PG_DB_NAME || 'test')
    .start()

  const env = {
    PG_HOST: container.getHost(),
    PG_PORT: container.getPort().toString(),
    PG_DB_NAME: container.getDatabase(),
    PG_USER: container.getUsername(),
    PG_USER_PASS: container.getPassword(),
    PG_LOG_SQL: 'true',
  }

  process.env.PG_HOST = env.PG_HOST
  process.env.PG_PORT = env.PG_PORT
  process.env.PG_DB_NAME = env.PG_DB_NAME
  process.env.PG_USER = env.PG_USER
  process.env.PG_USER_PASS = env.PG_USER_PASS
  process.env.PG_LOG_SQL = env.PG_LOG_SQL

  if (!shell.which('yarn')) {
    shell.echo("Sorry, this script requires 'yarn' to be installed!")
    shell.exit(1)
  }
  shell.cd(`${__dirname}/../../`)
  if (shell.exec('yarn migrate -c up -s fsb').code !== 0) {
    shell.echo('Error: failed to run fsb migrations!')
    shell.exit(1)
  }

  if (shell.exec('yarn migrate -c up -s public').code !== 0) {
    shell.echo('Error: failed to run dw migrations!')
    shell.exit(1)
  }
  return container
}
