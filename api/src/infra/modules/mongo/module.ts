import { Global, Module } from '@nestjs/common'

import { InjectionKeys } from '../injection-keys'
import { LoggerModule } from '../logger/logger.module'

import { MongoConnector } from './config'
import { ReportSettingRepository } from './ReportSetting/ReportSetting.repository'

@Global()
@Module({
  imports: [LoggerModule],
  providers: [
    MongoConnector,
    ReportSettingRepository,
    {
      provide: InjectionKeys.ReportSettingsDAO,
      useExisting: ReportSettingRepository,
    },
  ],
  exports: [ReportSettingRepository, InjectionKeys.ReportSettingsDAO],
})
export class MongoDBModule {}
