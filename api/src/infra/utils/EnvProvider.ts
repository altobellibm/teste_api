import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from '@aws-sdk/client-secrets-manager'

import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { Env } from '@/envs'

import { asyncResult } from '@/domain'

@Injectable()
export class EnvProvider {
  private readonly secretsManagerClient: SecretsManagerClient
  constructor(private readonly cfgSvc: ConfigService) {
    this.secretsManagerClient = new SecretsManagerClient()
  }

  async get<T>(name: string): Promise<T | undefined> {
    const env = this.cfgSvc.get<string>(Env.NODE_ENV) ?? 'local'
    if (env.toLowerCase() !== 'prod') {
      return this.cfgSvc.get<T>(name)
    }
    const [error, response] = await asyncResult(
      this.secretsManagerClient.send(
        new GetSecretValueCommand({
          SecretId: name,
        }),
      ),
    )
    if (error) return undefined
    if (response.SecretString) {
      return this.returnCastedValue<T>(response.SecretString)
    }
    if (response.SecretBinary) {
      const binaryAsString: string = String.fromCharCode.apply(
        null,
        response.SecretBinary,
      )
      return this.returnCastedValue<T>(binaryAsString)
    }
  }

  private returnCastedValue<T>(value: string): T {
    if (this.isBoolean(value)) return Boolean(value) as T
    if (this.isNumber(value)) return Number(value) as T
    return value as T
  }

  private isNumber(value: string): boolean {
    return !isNaN(Number(value))
  }

  private isBoolean(value: string): boolean {
    const val = value.trim().toLowerCase()
    return val === 'true' || val === 'false'
  }
}
