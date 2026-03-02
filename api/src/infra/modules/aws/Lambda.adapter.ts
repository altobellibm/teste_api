import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda'

import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { Env } from '@/envs'

import {
  asyncResult,
  Context,
  LambdaInvokeInput,
  LambdaProvider,
  PromisedResult,
  UnknownError,
} from '@/domain'
import { Logger } from '@/domain/shared/Logger'

import { InjectionKeys } from '../injection-keys'

@Injectable()
export class LambdaAdapter implements LambdaProvider, OnModuleDestroy {
  private readonly client: LambdaClient

  constructor(
    private readonly cfgSvc: ConfigService,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
  ) {
    const region = this.cfgSvc.get<string>(Env.AWS_REGION) ?? ''
    const nodeEnv = this.cfgSvc.get<string>(Env.NODE_ENV) ?? ''
    const accessKey = this.cfgSvc.get<string>(Env.AWS_ACCESS_KEY) ?? ''
    const secretKey = this.cfgSvc.get<string>(Env.AWS_SECRET_ACCESS_KEY) ?? ''

    if (nodeEnv === 'local') {
      this.client = new LambdaClient({
        region,
        credentials: {
          accessKeyId: accessKey,
          secretAccessKey: secretKey,
        },
      })
      return
    }

    this.client = new LambdaClient({
      region,
    })
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }

  async invoke(ctx: Context, input: LambdaInvokeInput): PromisedResult<Buffer> {
    const command = new InvokeCommand({
      FunctionName: input.functionName,
      Payload: input.payload,
    })

    const [error, result] = await asyncResult(this.client.send(command))

    if (error) {
      this.logger.error(ctx, 'erro ao invocar a função Lambda', error)
      return [
        new UnknownError(`erro ao invocar a função Lambda: ${error.message}`),
      ]
    }

    if (!result.Payload) {
      this.logger.error(
        ctx,
        `A função Lambda ${input.functionName} não retornou um payload válido`,
      )
      return [
        new UnknownError(
          `A função Lambda ${input.functionName} não retornou um payload válido`,
        ),
      ]
    }

    return [undefined, Buffer.from(result.Payload)]
  }
}
