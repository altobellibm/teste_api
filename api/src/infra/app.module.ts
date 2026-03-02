import { HttpModule } from '@nestjs/axios'
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { TerminusModule } from '@nestjs/terminus'

import { AuthController, AuthService } from '@/infra/contexts/Auth'
import { InjectionKeys, SqlModule } from '@/infra/modules'
import { UUIDGenerator } from '@/infra/utils'

import { SecureGuard } from './modules/auth/utils/SecureGuard'
import { AWSModule } from './modules/aws/module'
import { LoggerModule } from './modules/logger/logger.module'
import { MongoDBModule } from './modules/mongo/module'

import { BrandsController, BrandsService } from './contexts/Brands'
import { ChannelsController, ChannelsService } from './contexts/Channels'
import { CommonController, CommonService } from './contexts/Common'
import { CompaniesController, CompaniesService } from './contexts/Companies'
import {
  CompanyChannelController,
  CompanyChannelService,
} from './contexts/CompanyChannel'
import {
  CompanyClippersController,
  CompanyClippersService,
} from './contexts/CompanyClippers'
import {
  CompanyUsersController,
  CompanyUsersService,
} from './contexts/CompanyUsers'
import { FilesController, FilesService } from './contexts/Files'
import { HealthyHandler } from './contexts/Healthy/healthy.handler'
import { MakerController, MakerService } from './contexts/Maker'
import { MentionsController, MentionsService } from './contexts/Mentions'
import { MentionAuditService } from './contexts/Mentions/MentionAudit.service'
import { PublisherController, PublisherService } from './contexts/Publishers'
import { ReportsController, ReportsService } from './contexts/Reports'
import {
  ReportSettingsController,
  ReportSettingsService,
} from './contexts/ReportSettings'
import {
  SpokespeopleController,
  SpokespeopleService,
} from './contexts/Spokespeople'
import {
  SpreadsheetsController,
  SpreadsheetsService,
} from './contexts/Spreadsheets'
import {
  ThemeGroupsController,
  ThemeGroupsService,
} from './contexts/ThemeGroups'
import { ThemesController, ThemesService } from './contexts/Themes'
import { VehiclesController, VehiclesService } from './contexts/Vehicles'

import { ApproachesController, ApproachesService } from './contexts/Approaches'
import { CenaController } from './contexts/Cena/Cena.controller'
import { CenaService } from './contexts/Cena/Cena.service'
import { ClassificationTestController } from './contexts/ClassificationTest/ClassificationTest.controller'
import { ClassificationTestService } from './contexts/ClassificationTest/ClassificationTest.service'
import { ClippersController, ClippersService } from './contexts/Clippers'
import {
  FilterConfigController,
  FilterConfigService,
} from './contexts/FilterConfig'
import {
  JustificationsController,
  JustificationsService,
} from './contexts/Justifications'
import {
  KeyMessagesController,
  KeyMessagesService,
} from './contexts/KeyMessage'
import {
  PromptRulesController,
  PromptRulesService,
} from './contexts/PromptRules'
import { UsersController, UsersService } from './contexts/Users'
import { SecretsManagerAdapter } from './modules/aws/SecretManager.adapter'
import { EnvProvider } from './utils/EnvProvider'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [SecretsManagerAdapter.loadSecrets],
    }),
    EventEmitterModule.forRoot(),
    LoggerModule,
    HttpModule,
    TerminusModule,
    AWSModule,
    SqlModule,
    MongoDBModule,
  ],
  providers: [
    {
      provide: InjectionKeys.SecretsManager,
      useClass: SecretsManagerAdapter,
    },
    {
      provide: APP_GUARD,
      useClass: SecureGuard,
    },
    UUIDGenerator,
    {
      provide: InjectionKeys.IDGenerator,
      useExisting: UUIDGenerator,
    },
    EnvProvider,
    AuthService,
    CompaniesService,
    BrandsService,
    ClassificationTestService,
    ThemeGroupsService,
    ThemesService,
    ChannelsService,
    ClippersService,
    CompanyChannelService,
    SpokespeopleService,
    FilesService,
    SpreadsheetsService,
    MentionsService,
    MentionAuditService,
    VehiclesService,
    ReportsService,
    CommonService,
    PublisherService,
    CompanyClippersService,
    MakerService,
    CompanyUsersService,
    ReportSettingsService,
    UsersService,
    PromptRulesService,
    ApproachesService,
    JustificationsService,
    KeyMessagesService,
    FilterConfigService,
    CenaService,
  ],
  controllers: [
    HealthyHandler,
    AuthController,
    CompaniesController,
    BrandsController,
    ClassificationTestController,
    ThemeGroupsController,
    ThemesController,
    ChannelsController,
    ClippersController,
    CompanyChannelController,
    SpokespeopleController,
    SpreadsheetsController,
    MentionsController,
    FilesController,
    VehiclesController,
    ReportsController,
    CommonController,
    PublisherController,
    CompanyClippersController,
    MakerController,
    CompanyUsersController,
    ReportSettingsController,
    UsersController,
    PromptRulesController,
    ApproachesController,
    JustificationsController,
    KeyMessagesController,
    FilterConfigController,
    CenaController,
  ],
})
export class AppModule {}
