import { DataSource } from 'typeorm'

import { Global, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { InjectionKeys } from '../injection-keys'

import SQLConfig from './config'

import { LoggerModule } from '../logger/logger.module'
import { ApproachRepository } from './entities/Approach'
import { BlobRepository } from './entities/Blob'
import { BrandRepository } from './entities/Brand'
import { ChannelRepository } from './entities/Channel'
import { ClipperRepository } from './entities/Clipper'
import {
  CompanyCompetitorRepository,
  CompanyRepository,
} from './entities/Company'
import { CompanyChannelRepository } from './entities/CompanyChannel'
import { CompanyClipperRepository } from './entities/CompanyClipper'
import { CompanyMakerRepository } from './entities/CompanyMaker'
import { CompanyUsersRepository } from './entities/CompanyUser'
import { ConstraintRepository } from './entities/Constraint'
import { DataSourceRepository } from './entities/DataSource'
import { HealthCheckRepository } from './entities/HealthCheck'
import { LogRepository } from './entities/Log'
import { MentionRepository } from './entities/Mention'
import { PolarityRepository } from './entities/Polarity'
import { PostRepository, PostThemeRepository } from './entities/FPost'
import { PromptRepository } from './entities/Prompt/Prompt.repository'
import { PromptFocusRepository } from './entities/PromptFocus'
import { PromptRuleRepository } from './entities/PromptRule'
import { PromptTermRepository } from './entities/PromptTerm'
import { PublisherRepository } from './entities/Publisher'
import { QuoteRepository } from './entities/Quote'
import { ReportRepository } from './entities/Report'
import { RoleRepository } from './entities/Role'
import { SessionRepository } from './entities/Session'
import { ThemeRepository } from './entities/Theme'
import { ThemeGroupRepository } from './entities/ThemeGroup'
import { UploadRepository } from './entities/Upload'
import { UserRepository } from './entities/User'
import { VehicleRepository } from './entities/Vehicle'
import { TransactionalExecutor } from './TransactionalExecutor'
import { KeyMessageRepository } from './entities/KeyMessage'
import { DPostRepository } from './entities/DPost'
import { AuditHistoryRepository } from './entities/AuditHistory'
import { FilterConfigRepository } from './entities/FilterConfig/FilterConfig.repository'
import { ClassificationTestRepository } from './entities/ClassificationTest/ClassificationTest.repository'
import { PostKeyMessageRepository } from './entities/PostKeyMessage'
import { CenaRepository } from './entities/Cena/Cena.repository'
import { CenaUltraFiltersRepository } from './entities/CenaUltraFilters/CenaUltraFilters.repository'
import { InteractionWeightRepository } from './entities/InteractionWeight/InteractionWeight.repository'
import { JustificationRepository } from './entities/Justification'

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useClass: SQLConfig,
    }),
    LoggerModule,
  ],
  providers: [
    TransactionalExecutor,
    BlobRepository,
    BrandRepository,
    ChannelRepository,
    QuoteRepository,
    ClipperRepository,
    ClassificationTestRepository,
    CompanyRepository,
    CompanyChannelRepository,
    CompanyClipperRepository,
    CompanyCompetitorRepository,
    CompanyMakerRepository,
    CompanyUsersRepository,
    ConstraintRepository,
    DataSourceRepository,
    HealthCheckRepository,
    JustificationRepository,
    KeyMessageRepository,
    LogRepository,
    MentionRepository,
    PolarityRepository,
    PostRepository,
    PostThemeRepository,
    PromptRepository,
    PromptRuleRepository,
    PromptTermRepository,
    PublisherRepository,
    ReportRepository,
    RoleRepository,
    ThemeRepository,
    ThemeGroupRepository,
    UploadRepository,
    UserRepository,
    VehicleRepository,
    SessionRepository,
    AuditHistoryRepository,
    ApproachRepository,
    PromptFocusRepository,
    DPostRepository,
    PostKeyMessageRepository,
    CenaRepository,
    CenaUltraFiltersRepository,
    InteractionWeightRepository,
    {
      provide: InjectionKeys.BlobDAO,
      useExisting: BlobRepository,
    },
    {
      provide: InjectionKeys.BrandDAO,
      useExisting: BrandRepository,
    },
    {
      provide: InjectionKeys.ClipperDAO,
      useExisting: ClipperRepository,
    },
    {
      provide: InjectionKeys.ClassificationTestDAO,
      useExisting: ClassificationTestRepository,
    },
    {
      provide: InjectionKeys.ChannelDAO,
      useExisting: ChannelRepository,
    },
    {
      provide: InjectionKeys.DPostDAO,
      useExisting: DPostRepository,
    },
    {
      provide: InjectionKeys.PostKeyMessageDAO,
      useExisting: PostKeyMessageRepository,
    },
    {
      provide: InjectionKeys.QuoteDAO,
      useExisting: QuoteRepository,
    },
    {
      provide: InjectionKeys.CompanyDAO,
      useExisting: CompanyRepository,
    },
    {
      provide: InjectionKeys.CompanyChannelDAO,
      useExisting: CompanyChannelRepository,
    },
    {
      provide: InjectionKeys.CompanyClipperDAO,
      useExisting: CompanyClipperRepository,
    },
    {
      provide: InjectionKeys.CompanyCompetitorDAO,
      useExisting: CompanyCompetitorRepository,
    },
    {
      provide: InjectionKeys.CompanyMakerDAO,
      useExisting: CompanyMakerRepository,
    },
    {
      provide: InjectionKeys.CompanyUsersDAO,
      useExisting: CompanyUsersRepository,
    },
    {
      provide: InjectionKeys.ConstraintDAO,
      useExisting: ConstraintRepository,
    },
    {
      provide: InjectionKeys.DataSourceDAO,
      useExisting: DataSourceRepository,
    },
    {
      provide: InjectionKeys.HealthCheckDAO,
      useExisting: HealthCheckRepository,
    },
    {
      provide: InjectionKeys.LogDAO,
      useExisting: LogRepository,
    },
    {
      provide: InjectionKeys.MentionDAO,
      useExisting: MentionRepository,
    },
    {
      provide: InjectionKeys.PolarityDAO,
      useExisting: PolarityRepository,
    },
    {
      provide: InjectionKeys.PostDAO,
      useExisting: PostRepository,
    },
    {
      provide: InjectionKeys.PostThemeDAO,
      useExisting: PostThemeRepository,
    },
    {
      provide: InjectionKeys.PublisherDAO,
      useExisting: PublisherRepository,
    },
    {
      provide: InjectionKeys.ReportDAO,
      useExisting: ReportRepository,
    },
    {
      provide: InjectionKeys.RoleDAO,
      useExisting: RoleRepository,
    },
    {
      provide: InjectionKeys.ThemeDAO,
      useExisting: ThemeRepository,
    },
    {
      provide: InjectionKeys.ThemeGroupDAO,
      useExisting: ThemeGroupRepository,
    },
    {
      provide: InjectionKeys.UploadDAO,
      useExisting: UploadRepository,
    },
    {
      provide: InjectionKeys.UserDAO,
      useExisting: UserRepository,
    },
    {
      provide: InjectionKeys.VehicleDAO,
      useExisting: VehicleRepository,
    },
    {
      provide: InjectionKeys.SessionDAO,
      useExisting: SessionRepository,
    },
    {
      provide: InjectionKeys.PromptDAO,
      useExisting: PromptRepository,
    },
    {
      provide: InjectionKeys.PromptRuleDAO,
      useExisting: PromptRuleRepository,
    },
    {
      provide: InjectionKeys.PromptTermDAO,
      useExisting: PromptTermRepository,
    },
    {
      provide: InjectionKeys.PromptFocusDAO,
      useExisting: PromptFocusRepository,
    },
    {
      provide: InjectionKeys.ApproachDAO,
      useExisting: ApproachRepository,
    },
    {
      provide: InjectionKeys.AuditHistoryDAO,
      useExisting: AuditHistoryRepository,
    },
    {
      provide: InjectionKeys.PromptFocusDAO,
      useExisting: PromptFocusRepository,
    },
    {
      provide: InjectionKeys.JustificationDAO,
      useExisting: JustificationRepository,
    },
    {
      provide: InjectionKeys.KeyMessageDAO,
      useExisting: KeyMessageRepository,
    },
    {
      provide: InjectionKeys.FilterConfigDAO,
      useClass: FilterConfigRepository,
    },
    {
      provide: InjectionKeys.CenaDAO,
      useClass: CenaRepository,
    },
    {
      provide: InjectionKeys.CenaUltraFiltersDAO,
      useClass: CenaUltraFiltersRepository,
    },
    {
      provide: InjectionKeys.InteractionWeightDAO,
      useClass: InteractionWeightRepository,
    },
  ],
  exports: [
    TypeOrmModule,
    TransactionalExecutor,
    BlobRepository,
    BrandRepository,
    ClipperRepository,
    ClassificationTestRepository,
    ChannelRepository,
    QuoteRepository,
    CompanyRepository,
    CompanyChannelRepository,
    CompanyClipperRepository,
    CompanyCompetitorRepository,
    CompanyMakerRepository,
    CompanyUsersRepository,
    ConstraintRepository,
    DataSourceRepository,
    HealthCheckRepository,
    JustificationRepository,
    KeyMessageRepository,
    LogRepository,
    MentionRepository,
    PolarityRepository,
    PostRepository,
    PostThemeRepository,
    PromptRepository,
    PromptRuleRepository,
    PromptTermRepository,
    PublisherRepository,
    ReportRepository,
    RoleRepository,
    ThemeRepository,
    ThemeGroupRepository,
    UploadRepository,
    UserRepository,
    VehicleRepository,
    SessionRepository,
    ApproachRepository,
    AuditHistoryRepository,
    PromptFocusRepository,
    DPostRepository,
    CenaRepository,
    CenaUltraFiltersRepository,
    InteractionWeightRepository,

    InjectionKeys.BlobDAO,
    InjectionKeys.BrandDAO,
    InjectionKeys.ClipperDAO,
    InjectionKeys.ClassificationTestDAO,
    InjectionKeys.ChannelDAO,
    InjectionKeys.QuoteDAO,
    InjectionKeys.CompanyDAO,
    InjectionKeys.CompanyChannelDAO,
    InjectionKeys.CompanyClipperDAO,
    InjectionKeys.CompanyCompetitorDAO,
    InjectionKeys.CompanyMakerDAO,
    InjectionKeys.CompanyUsersDAO,
    InjectionKeys.ConstraintDAO,
    InjectionKeys.DataSourceDAO,
    InjectionKeys.DPostDAO,
    InjectionKeys.PostKeyMessageDAO,
    InjectionKeys.HealthCheckDAO,
    InjectionKeys.JustificationDAO,
    InjectionKeys.KeyMessageDAO,
    InjectionKeys.LogDAO,
    InjectionKeys.MentionDAO,
    InjectionKeys.PolarityDAO,
    InjectionKeys.PostDAO,
    InjectionKeys.PostThemeDAO,
    InjectionKeys.PromptDAO,
    InjectionKeys.PromptRuleDAO,
    InjectionKeys.PromptTermDAO,
    InjectionKeys.PublisherDAO,
    InjectionKeys.ReportDAO,
    InjectionKeys.RoleDAO,
    InjectionKeys.ThemeDAO,
    InjectionKeys.ThemeGroupDAO,
    InjectionKeys.UploadDAO,
    InjectionKeys.UserDAO,
    InjectionKeys.VehicleDAO,
    InjectionKeys.SessionDAO,
    InjectionKeys.ApproachDAO,
    InjectionKeys.AuditHistoryDAO,
    InjectionKeys.PromptFocusDAO,
    InjectionKeys.FilterConfigDAO,
    InjectionKeys.CenaDAO,
    InjectionKeys.CenaUltraFiltersDAO,
    InjectionKeys.InteractionWeightDAO,
  ],
})
export class SqlModule {
  constructor(private dataSource: DataSource) {}
}
