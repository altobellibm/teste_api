import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from '@aws-sdk/client-secrets-manager'
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { Context, UnknownError } from '@/domain'
import { Env } from '@/envs'

@Injectable()
export class SecretsManagerAdapter implements OnModuleInit, OnModuleDestroy {
  private readonly defaultCtx = Context.dummy()
  private client: SecretsManagerClient
  private secrets: Record<string, string> = {}

  constructor(private cfgSvc: ConfigService) {
    const region = this.cfgSvc.get<string>(Env.AWS_REGION) ?? 'us-east-1'
    this.client = new SecretsManagerClient({ region })
  }

  static async loadSecrets(): Promise<Record<string, string>> {
    if (process.env.NODE_ENV === 'local') return {}
    const region = process.env.AWS_REGION ?? 'us-east-1'
    const secretId = process.env.SECRET_MANAGER_NAME

    const client = new SecretsManagerClient({ region })
    const data = await client.send(
      new GetSecretValueCommand({ SecretId: secretId }),
    )

    if (!data.SecretString) {
      throw new UnknownError(`secret ${secretId} sem conteúdo`)
    }

    const secrets = JSON.parse(data.SecretString) as Record<string, string>
    Object.assign(process.env, secrets)
    return secrets
  }

  async onModuleInit(): Promise<void> {
    this.secrets = await SecretsManagerAdapter.loadSecrets()
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }
}
