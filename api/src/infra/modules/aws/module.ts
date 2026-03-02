import { Global, Module } from '@nestjs/common'

import { InjectionKeys } from '../injection-keys'
import { LoggerModule } from '../logger/logger.module'

import { LambdaAdapter } from './Lambda.adapter'
import { S3Adapter } from './S3.adapter'
import { SecretsManagerAdapter } from './SecretManager.adapter'
import { SQSProducerAdapter } from './SQSProducer.adapter'

@Global()
@Module({
  imports: [LoggerModule],
  providers: [
    SecretsManagerAdapter,
    S3Adapter,
    SQSProducerAdapter,
    LambdaAdapter,
    {
      provide: InjectionKeys.SecretsManager,
      useExisting: SecretsManagerAdapter,
    },
    {
      provide: InjectionKeys.StorageProvider,
      useExisting: S3Adapter,
    },
    {
      provide: InjectionKeys.EventBrokerProvider,
      useExisting: SQSProducerAdapter,
    },
    {
      provide: InjectionKeys.LambdaProvider,
      useExisting: LambdaAdapter,
    },
  ],
  exports: [
    SecretsManagerAdapter,
    S3Adapter,
    SQSProducerAdapter,
    LambdaAdapter,

    InjectionKeys.SecretsManager,
    InjectionKeys.StorageProvider,
    InjectionKeys.EventBrokerProvider,
    InjectionKeys.LambdaProvider,
  ],
})
export class AWSModule {}
