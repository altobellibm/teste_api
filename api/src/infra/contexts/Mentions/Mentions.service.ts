import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import {
  MentionHistoryEntry,
  MentionResponse,
  Paged,
  SearchResponse,
  UpdateMentionRequest,
} from '@shared/models'

import { Context, Paginator, ResourceNotFoundError } from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { AuditHistoryDAO } from '@/domain/AuditHistory'
import { BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { KeyMessageDAO } from '@/domain/KeyMessage'
import { Mention, MentionDAO } from '@/domain/Mentions'
import { PostDAO, PostThemeDAO } from '@/domain/Post'
import { PostKeyMessageDAO } from '@/domain/PostKeyMessage'
import { RoleDAO } from '@/domain/Role'
import { InvalidInputError, StorageProvider } from '@/domain/shared'
import { Logger } from '@/domain/shared/Logger'
import { ThemeDAO } from '@/domain/Theme'
import { ThemeGroupDAO } from '@/domain/ThemeGroup'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { DPostRepository } from '@/infra/modules/sql/entities/DPost'
import { AddKeyMessageToMentionUseCase } from '@/logic/mention/AddKeyMessageToMention.usecase'
import { BatchDeleteMentionsUseCase } from '@/logic/mention/BatchDeleteMentions.usecase'
import { BatchUpdateMentionsUseCase } from '@/logic/mention/BatchUpdateMentions.usecase'
import { DeleteThemeAssociationUseCase } from '@/logic/mention/DeleteThemeAssociation.usecase'
import { ExportMentionsUseCase } from '@/logic/mention/ExportMentions.usecase'
import { GetMentionKeyMessagesUseCase } from '@/logic/mention/GetMentionKeyMessages.usecase'
import { RemoveKeyMessageFromMentionUseCase } from '@/logic/mention/RemoveKeyMessageFromMention.usecase'
import { UpdateMentionUseCase } from '@/logic/mention/UpdateMention.usecase'
import { DataSource } from 'typeorm'

import { IDGenerator } from '@/logic/shared'
import { Errors } from '@shared/errors'
import { MentionAuditService } from './MentionAudit.service'
import { AuditHistoryEnricher } from './utils/AuditHistoryLogic'
import {
  FilterOptions,
  MentionFilterBuilder,
} from './utils/MentionFilterBuilder'
import { MentionResponseMapper } from './utils/MentionResponseMapper'
import { MentionSorter } from './utils/MentionSorter'

export type ListInput = {
  companyID: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  brandIDs?: string[]
  polarities?: string[]
  excludedPolarities?: string[]
  channelInternalIDs?: number[]
  excludedChannelInternalIDs?: number[]
  roleInternalIDs?: number[]
  excludedRoleInternalIDs?: number[]
  themeGroupInternalIDs?: number[]
  excludedThemeGroupInternalIDs?: number[]
  themeInternalIDs?: number[]
  excludedThemeInternalIDs?: number[]
  publisherInternalIDs?: number[]
  excludedPublisherInternalIDs?: number[]
  sourceInternalIDs?: number[]
  excludedSourceInternalIDs?: number[]
  profileNames?: string[]
  excludedProfileNames?: string[]
  content?: string
  paginator: Paginator<Mention>
  approachInternalIDs?: number[]
  excludedApproachInternalIDs?: number[]
  engagementType?: string
  engagementMin?: number
  engagementMax?: number
  spokespersonInternalIDs?: number[]
  excludedSpokespersonInternalIDs?: number[]
  hasChanges?: boolean
  hasContentIssues?: boolean
}

export type ProfileSearchInput = {
  companyID: string
  name: string
  size: number
}

export type BatchUpdateInput = {
  brandID?: string
  polarityInternalID?: number
  roleInternalID?: number
  approachInternalID?: number
  themeUpdates?: {
    oldThemeInternalID: number
    newThemeInternalID: number
  }[]
  themeAdditions?: {
    themeGroupInternalID: number
    themeInternalID: number
  }[]
  themeDeletions?: {
    themeInternalID: number
  }[]
}

@Injectable()
export class MentionsService {
  private readonly auditHistoryEnricher: AuditHistoryEnricher
  private readonly mentionFilterBuilder: MentionFilterBuilder
  private readonly mentionSorter: MentionSorter
  private readonly mentionResponseMapper: MentionResponseMapper

  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.PostDAO)
    private readonly postDAO: PostDAO,
    @Inject(InjectionKeys.PostThemeDAO)
    private readonly postThemeDAO: PostThemeDAO,
    @Inject(InjectionKeys.MentionDAO)
    private readonly mentionDAO: MentionDAO,
    @Inject(InjectionKeys.ThemeDAO)
    private readonly themeDAO: ThemeDAO,
    @Inject(InjectionKeys.ThemeGroupDAO)
    private readonly themeGroupDAO: ThemeGroupDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.BrandDAO)
    private readonly brandDAO: BrandDAO,
    @Inject(InjectionKeys.RoleDAO)
    private readonly roleDAO: RoleDAO,
    @Inject(InjectionKeys.AuditHistoryDAO)
    private readonly auditHistoryDAO: AuditHistoryDAO,
    @Inject(InjectionKeys.ApproachDAO)
    private readonly approachDAO: ApproachDAO,
    @Inject(InjectionKeys.PostKeyMessageDAO)
    private readonly postKeyMessageDAO: PostKeyMessageDAO,
    @Inject(InjectionKeys.KeyMessageDAO)
    private readonly keyMessageDAO: KeyMessageDAO,
    private readonly dpostRepository: DPostRepository,
    private readonly auditService: MentionAuditService,
    private readonly dataSource: DataSource,
  ) {
    this.auditHistoryEnricher = new AuditHistoryEnricher(
      this.roleDAO,
      this.approachDAO,
      this.auditHistoryDAO,
      this.companyDAO,
      this.logger,
    )
    this.mentionFilterBuilder = new MentionFilterBuilder()
    this.mentionSorter = new MentionSorter()
    this.mentionResponseMapper = new MentionResponseMapper()
  }

  async listMentions(
    ctx: Context,
    input: ListInput,
  ): Promise<Paged<MentionResponse>> {
    const {
      companyID,
      startDate,
      endDate,
      startTime,
      endTime,
      brandIDs,
      themeGroupInternalIDs,
      paginator,
      content,
      roleInternalIDs,
      excludedRoleInternalIDs,
      ...optionals
    } = input

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to search mentions for company ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [competingCompaniesError, competingCompanies] =
      await this.companyDAO.fetchCompetitors(ctx, company.internalID)
    if (competingCompaniesError) {
      this.logger.error(
        ctx,
        `failed to search competing companies for company ${companyID}`,
        competingCompaniesError,
      )
      if (Errors.matchError(competingCompaniesError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const companyIDs = [companyID, ...competingCompanies.map((c) => c.id)]

    let roleNames: string[] | undefined
    let excludedRoleNames: string[] | undefined

    if (roleInternalIDs && roleInternalIDs.length > 0) {
      const [roleError, roles] = await this.roleDAO.fetchMany(
        ctx,
        {
          id: { In: roleInternalIDs },
        },
        { limit: 9999, offset: 0, order: {} },
      )
      if (roleError) {
        this.logger.error(ctx, 'failed to fetch roles by IDs', roleError)
        throw new InternalServerErrorException()
      }
      const [, roleList] = roles
      roleNames = roleList.map((r) => r.name)
    }

    if (excludedRoleInternalIDs && excludedRoleInternalIDs.length > 0) {
      const [roleError, roles] = await this.roleDAO.fetchMany(
        ctx,
        {
          id: { In: excludedRoleInternalIDs },
        },
        { limit: 9999, offset: 0, order: {} },
      )
      if (roleError) {
        this.logger.error(
          ctx,
          'failed to fetch excluded roles by IDs',
          roleError,
        )
        throw new InternalServerErrorException()
      }
      const [, roleList] = roles
      excludedRoleNames = roleList.map((r) => r.name)
    }

    const filterOptions: FilterOptions = {
      companyIDs,
      startDate,
      endDate,
      startTime,
      endTime,
      brandIDs,
      themeGroupInternalIDs: themeGroupInternalIDs || [],
      ...optionals,
      content,
      ...(roleNames && { roleNames }),
      ...(excludedRoleNames && { excludedRoleNames }),
    }

    const filter = this.mentionFilterBuilder.build(filterOptions)

    const [error, paginatedElements] = await this.mentionDAO.fetchMany(
      ctx,
      filter,
      paginator,
    )

    if (error) {
      this.logger.error(
        ctx,
        `failed to search mentions for company ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        `Ocorreu um erro desconhecido ao listar as menções da empresa ${companyID}`,
      )
    }

    const [total, mentions] = paginatedElements

    this.mentionSorter.sort(mentions, paginator)

    const uniqueThemeGroupIDs = [
      ...new Set(mentions.flatMap((mention) => mention.themeGroupIDs)),
    ]

    const [themeGroupError, themeGroupsPaginated] =
      await this.themeGroupDAO.fetchMany(ctx, {
        companyInternalID: company.internalID,
        internalID: { In: uniqueThemeGroupIDs },
      })

    if (themeGroupError) {
      this.logger.error(
        ctx,
        `failed to search theme groups for company ${companyID}`,
        themeGroupError,
      )
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao listar os grupos de empresa!',
      )
    }

    const [, themeGroups] = themeGroupsPaginated
    const themeGroupMap = new Map<number, string>()
    for (const group of themeGroups) {
      themeGroupMap.set(group.internalID, group.name)
    }

    const postIDs = mentions.map((mention) => mention.postID)
    let keyMessagesByPostID = new Map<string, any[]>()

    if (postIDs.length > 0) {
      const [keyMessagesError, keyMessages] =
        await this.postKeyMessageDAO.fetchByPostIDs(
          ctx,
          company.internalID,
          postIDs,
        )

      if (!keyMessagesError && keyMessages) {
        keyMessages.forEach((km) => {
          if (km.keyMessage?.message) {
            if (!keyMessagesByPostID.has(km.postID)) {
              keyMessagesByPostID.set(km.postID, [])
            }
            keyMessagesByPostID.get(km.postID)!.push({
              messageOrder: km.messageOrder,
              message: km.keyMessage.message,
              isActive: km.keyMessage.isActive || false,
            })
          }
        })
      }
    }

    const elements = this.mentionResponseMapper.mapToResponse(
      mentions,
      themeGroupMap,
      keyMessagesByPostID,
    )

    return {
      total,
      elements,
      pages: Math.ceil(total / paginator.limit),
    } as Paged<MentionResponse>
  }

  async updateMention(
    ctx: Context,
    companyID: string,
    mentionID: string,
    request: UpdateMentionRequest,
  ): Promise<void> {
    const useCase = new UpdateMentionUseCase({
      companyDAO: this.companyDAO,
      postDAO: this.postDAO,
      postThemeDAO: this.postThemeDAO,
      themeDAO: this.themeDAO,
      mentionDAO: this.mentionDAO,
      brandDAO: this.brandDAO,
      roleDAO: this.roleDAO,
      approachDAO: this.approachDAO,
      keyMessageDAO: this.keyMessageDAO,
      postKeyMessageDAO: this.postKeyMessageDAO,
      auditService: this.auditService,
      dataSource: this.dataSource,
    })
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          mentionID,
          brandID: request.brandID,
          polarityInternalID: request.polarityInternalID,
          roleInternalID: request.roleInternalID,
          approachInternalID: request.approachInternalID,
          themeUpdates: request.themeUpdates,
          themeAdditions: request.themeAdditions,
          themeDeletions: request.themeDeletions,
          keyMessageReplacements: request.keyMessageReplacements,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async deleteMention(
    ctx: Context,
    companyID: string,
    mentionID: string,
  ): Promise<void> {
    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (fetchCompanyError) {
      this.logger.error(
        ctx,
        `failed to fetch company '${companyID}'`,
        fetchCompanyError,
      )
      if (Errors.matchError(fetchCompanyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [deleteError] = await this.postDAO.delete(
      ctx,
      company.internalID,
      mentionID,
    )
    if (deleteError) {
      throw new InternalServerErrorException()
    }
  }

  async exportMentions(ctx: Context, input: ListInput): Promise<string> {
    const useCase = new ExportMentionsUseCase({
      companyDAO: this.companyDAO,
      mentionDAO: this.mentionDAO,
      themeGroupDAO: this.themeGroupDAO,
      storageProvider: this.storageProvider,
      idGenerator: this.idGenerator,
      roleDAO: this.roleDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<string> => {
        const [error, url] = await useCase.execute(txCtx, input)
        if (error) {
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          throw new InternalServerErrorException()
        }
        return url
      },
    )
  }

  async deleteThemeAssociation(
    ctx: Context,
    companyID: string,
    mentionID: string,
    themeID: number,
    brandID: number,
  ): Promise<void> {
    const useCase = new DeleteThemeAssociationUseCase({
      companyDAO: this.companyDAO,
      mentionDAO: this.mentionDAO,
      postThemeDAO: this.postThemeDAO,
      themeDAO: this.themeDAO,
      themeGroupDAO: this.themeGroupDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          mentionID,
          themeID,
          brandID,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async batchUpdateMentions(
    ctx: Context,
    companyID: string,
    mentionIds: string[],
    updates: BatchUpdateInput,
  ): Promise<void> {
    const useCase = new BatchUpdateMentionsUseCase({
      companyDAO: this.companyDAO,
      mentionDAO: this.mentionDAO,
      postDAO: this.postDAO,
      postThemeDAO: this.postThemeDAO,
      themeDAO: this.themeDAO,
      brandDAO: this.brandDAO,
      roleDAO: this.roleDAO,
      approachDAO: this.approachDAO,
      postKeyMessageDAO: this.postKeyMessageDAO,
      auditService: this.auditService,
      dataSource: this.dataSource,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          mentionIds,
          updates,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async batchDeleteMentions(
    ctx: Context,
    companyID: string,
    mentionIds: string[],
  ): Promise<void> {
    const useCase = new BatchDeleteMentionsUseCase({
      companyDAO: this.companyDAO,
      postDAO: this.postDAO,
      postThemeDAO: this.postThemeDAO,
      mentionDAO: this.mentionDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          mentionIds,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async searchProfiles(
    ctx: Context,
    input: ProfileSearchInput,
  ): Promise<SearchResponse[]> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to search profiles for company ${input.companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [competingCompaniesError, competingCompanies] =
      await this.companyDAO.fetchCompetitors(ctx, company.internalID)
    if (competingCompaniesError) {
      this.logger.error(
        ctx,
        `failed to search competing companies for company ${input.companyID}`,
        competingCompaniesError,
      )
      if (Errors.matchError(competingCompaniesError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const companyInternalIDs = [
      company.internalID,
      ...competingCompanies.map((c) => c.internalID),
    ]

    const [profilesError, profiles] =
      await this.dpostRepository.searchProfilesMultipleCompanies(
        ctx,
        companyInternalIDs,
        input.name,
        input.size,
      )

    if (profilesError) {
      this.logger.error(
        ctx,
        `failed to search profiles for company ${input.companyID}`,
        profilesError,
      )
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao buscar perfis',
      )
    }

    return profiles.map((profile) => ({
      text: profile.text,
      value: profile.value,
    }))
  }

  async getMentionHistory(
    ctx: Context,
    companyID: string,
    postID: string,
  ): Promise<MentionHistoryEntry[]> {
    return this.auditHistoryEnricher.getMentionHistory(ctx, companyID, postID)
  }

  async getMentionKeyMessages(
    ctx: Context,
    companyID: string,
    postIDs: string[],
  ): Promise<any> {
    const useCase = new GetMentionKeyMessagesUseCase({
      companyDAO: this.companyDAO,
      postKeyMessageDAO: this.postKeyMessageDAO,
    })

    const [error, keyMessages] = await useCase.execute(ctx, {
      companyID,
      postIDs,
    })

    if (error) {
      this.logger.error(
        ctx,
        `failed to get key messages for mentions in company ${companyID}`,
        error,
      )
      throw new InternalServerErrorException()
    }

    const groupedByPostID = keyMessages.reduce(
      (acc, km) => {
        if (!acc[km.postID]) {
          acc[km.postID] = []
        }
        acc[km.postID].push({
          messageOrder: km.messageOrder,
          message: km.keyMessage?.message || '',
          isActive: km.keyMessage?.isActive || false,
        })
        return acc
      },
      {} as Record<
        string,
        { messageOrder: number; message: string; isActive: boolean }[]
      >,
    )

    return groupedByPostID
  }

  async addKeyMessageToMention(
    ctx: Context,
    companyID: string,
    postID: string,
    messageOrder: number,
  ): Promise<void> {
    const useCase = new AddKeyMessageToMentionUseCase({
      companyDAO: this.companyDAO,
      keyMessageDAO: this.keyMessageDAO,
      postKeyMessageDAO: this.postKeyMessageDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          postID,
          messageOrder,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }

  async removeKeyMessageFromMention(
    ctx: Context,
    companyID: string,
    postID: string,
    messageOrder: number,
  ): Promise<void> {
    const useCase = new RemoveKeyMessageFromMentionUseCase({
      companyDAO: this.companyDAO,
      postKeyMessageDAO: this.postKeyMessageDAO,
    })

    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [error] = await useCase.execute(txCtx, {
          companyID,
          postID,
          messageOrder,
        })
        if (error) {
          throw new BadRequestException(error.message)
        }
      },
    )
  }
}
