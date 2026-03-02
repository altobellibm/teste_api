import { Global, Module } from '@nestjs/common'

import { InjectionKeys } from '../injection-keys'
import { ConsoleLogger } from '../logger/logger.adapter'

@Global()
@Module({
  providers: [
    ConsoleLogger,
    {
      provide: InjectionKeys.Logger,
      useExisting: ConsoleLogger,
    },
  ],
  exports: [ConsoleLogger, InjectionKeys.Logger],
})
export class LoggerModule {}
