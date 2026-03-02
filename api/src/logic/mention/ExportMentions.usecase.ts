import {
  Context,
  Filter,
  Keys,
  Paginator,
  PromisedResult,
  StgAddInput,
  StgGetUrlInput,
  StorageProvider,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { Mention, MentionDAO } from '@/domain/Mentions'
import { RoleDAO } from '@/domain/Role'
import { stringToDate } from '@/infra/utils'
import { generateExcel } from '@/infra/utils/generateCSV'
import { IDGenerator } from '../shared'
import { ThemeGroupDAO } from '@/domain/ThemeGroup'
import { Str } from '@/domain/shared'
import { BooleanSearchParser } from '@/infra/contexts/Mentions/utils/BooleanSearchParser'

export type UseCaseInput = {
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
}

function mapMentionsToExcelRows(
  mentions: Mention[],
  themeGroupMap: Map<number, string>,
  maxThemes: number,
  maxThemeGroupIDs: number,
): Record<string, any>[] {
  return mentions.map((mention) => {
    const row: Record<string, any> = {
      'Hora do post': mention.time,
      'Data da menção': mention.date,
      'Link da menção': mention.hyperlink.replace(/\\/g, '/'),
      Publicação: mention.publication,
      Nickname: mention.publisher,
      'Nome do perfil': mention.profile,
      Título: mention.title,
      Polaridade: mention.polarity,
      'Tipo Publicador': mention.publisherType,
      Abordagem: mention.role,
      Formato: mention.approach,
      Marca: mention.brand,
      Alcance: mention.potentialReach * 0.2,
      Canal: mention.channelName,
      Curtidas: mention.likes,
      Comentários: mention.comments,
      Visualizações: mention.views,
      Reações: mention.reactions,
      Compartilhamentos: mention.shares,
      'Total Interações': mention.totalInteractions,
      'Porta-vozes': mention.spokespersons?.join(', ') ?? '',
    }

    for (let i = 0; i < maxThemes; i++) {
      const columnName = `Tema ${i + 1}`
      if (i < (mention.themes?.length ?? 0)) {
        row[columnName] = mention.themes?.[i] ?? ''
      }
    }

    for (let i = 0; i < maxThemeGroupIDs; i++) {
      const columnName = `Grupo Tema ${i + 1}`
      if (i < (mention.themeGroupIDs?.length ?? 0)) {
        const groupId = mention.themeGroupIDs?.[i] ?? ''
        row[columnName] = themeGroupMap.get(groupId) || ''
      }
    }

    return row
  })
}

export class ExportMentionsUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly mentionDAO: MentionDAO
  private readonly themeGroupDAO: ThemeGroupDAO
  private readonly storageProvider: StorageProvider
  private readonly idGenerator: IDGenerator
  private readonly roleDAO: RoleDAO

  constructor(constructor: {
    companyDAO: CompanyDAO
    mentionDAO: MentionDAO
    themeGroupDAO: ThemeGroupDAO
    storageProvider: StorageProvider
    idGenerator: IDGenerator
    roleDAO: RoleDAO
  }) {
    this.companyDAO = constructor.companyDAO
    this.mentionDAO = constructor.mentionDAO
    this.storageProvider = constructor.storageProvider
    this.idGenerator = constructor.idGenerator
    this.themeGroupDAO = constructor.themeGroupDAO
    this.roleDAO = constructor.roleDAO
  }

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<string> {
    const {
      companyID,
      startDate,
      endDate,
      brandIDs,
      themeGroupInternalIDs,
      paginator,
      roleInternalIDs,
      excludedRoleInternalIDs,
      ...optionals
    } = input

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      return [companyError]
    }

    const [competingCompaniesError, competingCompanies] =
      await this.companyDAO.fetchCompetitors(ctx, company.internalID)
    if (competingCompaniesError) {
      return [competingCompaniesError]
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
        return [roleError]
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
        return [roleError]
      }
      const [, roleList] = roles
      excludedRoleNames = roleList.map((r) => r.name)
    }

    const filter: Filter<Mention> = {
      companyID: { In: companyIDs },
      date: {
        Between: [stringToDate(startDate), stringToDate(endDate)],
      },
    }

    if (themeGroupInternalIDs?.length) {
      filter.themeGroupIDs = { ArrayOverlap: themeGroupInternalIDs }
    }

    if (brandIDs?.length) {
      filter.brandID = { In: brandIDs }
    }

    if (
      !Str.from(optionals.startTime).isBlank &&
      !Str.from(optionals.endTime).isBlank
    ) {
      filter.time = {
        Between: [optionals.startTime, optionals.endTime],
      }
    }

    if (optionals.polarities?.length)
      filter.polarity = { In: optionals.polarities }
    if (optionals.channelInternalIDs?.length)
      filter.channelInternalID = { In: optionals.channelInternalIDs }
    if (roleNames?.length) filter.role = { In: roleNames }
    if (optionals.themeInternalIDs?.length)
      filter.themeIDs = { ArrayOverlap: optionals.themeInternalIDs }
    if (optionals.publisherInternalIDs?.length)
      filter.publisherTypeID = { In: optionals.publisherInternalIDs }
    if (optionals.sourceInternalIDs?.length)
      filter.sourceInternalID = { In: optionals.sourceInternalIDs }
    if (optionals.content) {
      filter.publication = BooleanSearchParser.buildContentFilter(
        optionals.content,
      )
    }
    if (optionals.approachInternalIDs?.length)
      filter.approachInternalID = { In: optionals.approachInternalIDs }
    if (optionals.spokespersonInternalIDs?.length)
      filter.spokespersonInternalIDs = {
        ArrayOverlap: optionals.spokespersonInternalIDs,
      }
    if (optionals.profileNames?.length)
      filter.profile = { In: optionals.profileNames }

    if (optionals.engagementType) {
      const applyEngagementFilter = (
        field: keyof Pick<
          Mention,
          | 'likes'
          | 'comments'
          | 'shares'
          | 'views'
          | 'reactions'
          | 'totalInteractions'
          | 'followers'
        >,
      ) => {
        if (
          optionals.engagementMin !== undefined &&
          optionals.engagementMax !== undefined
        ) {
          ;(filter as any)[field] = {
            Between: [optionals.engagementMin, optionals.engagementMax],
          }
        } else if (optionals.engagementMin !== undefined) {
          ;(filter as any)[field] = { MoreThan: optionals.engagementMin - 1 }
        } else if (optionals.engagementMax !== undefined) {
          ;(filter as any)[field] = { LessThan: optionals.engagementMax + 1 }
        }
      }

      const engagementFieldMap: Record<
        string,
        keyof Pick<
          Mention,
          | 'likes'
          | 'comments'
          | 'shares'
          | 'views'
          | 'reactions'
          | 'totalInteractions'
          | 'followers'
        >
      > = {
        likes: 'likes',
        comments: 'comments',
        shares: 'shares',
        views: 'views',
        reactions: 'reactions',
        totalInteractions: 'totalInteractions',
        followers: 'followers',
      }

      const field = engagementFieldMap[optionals.engagementType]
      if (field) {
        applyEngagementFilter(field)
      }
    }

    if (optionals.excludedPolarities?.length) {
      const excludeOperation = { NotIn: optionals.excludedPolarities }
      filter.polarity =
        filter.polarity ?
          { And: [filter.polarity as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedChannelInternalIDs?.length) {
      const excludeOperation = { NotIn: optionals.excludedChannelInternalIDs }
      filter.channelInternalID =
        filter.channelInternalID ?
          { And: [filter.channelInternalID as any, excludeOperation] }
        : excludeOperation
    }

    if (excludedRoleNames?.length) {
      const excludeOperation = { NotIn: excludedRoleNames }
      filter.role =
        filter.role ?
          { And: [filter.role as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedThemeInternalIDs?.length) {
      const excludeOperation = {
        ArrayNotOverlap: optionals.excludedThemeInternalIDs,
      }
      filter.themeIDs =
        filter.themeIDs ?
          { And: [filter.themeIDs as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedPublisherInternalIDs?.length) {
      const excludeOperation = { NotIn: optionals.excludedPublisherInternalIDs }
      filter.publisherTypeID =
        filter.publisherTypeID ?
          { And: [filter.publisherTypeID as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedSourceInternalIDs?.length) {
      const excludeOperation = { NotIn: optionals.excludedSourceInternalIDs }
      filter.sourceInternalID =
        filter.sourceInternalID ?
          { And: [filter.sourceInternalID as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedApproachInternalIDs?.length) {
      const excludeOperation = { NotIn: optionals.excludedApproachInternalIDs }
      filter.approachInternalID =
        filter.approachInternalID ?
          { And: [filter.approachInternalID as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedSpokespersonInternalIDs?.length) {
      const excludeOperation = {
        ArrayNotOverlap: optionals.excludedSpokespersonInternalIDs,
      }
      filter.spokespersonInternalIDs =
        filter.spokespersonInternalIDs ?
          { And: [filter.spokespersonInternalIDs as any, excludeOperation] }
        : excludeOperation
    }

    if (optionals.excludedProfileNames?.length) {
      const excludeOperation = { NotIn: optionals.excludedProfileNames }
      filter.profile =
        filter.profile ?
          { And: [filter.profile as any, excludeOperation] }
        : excludeOperation
    }

    const [error, paginatedElements] = await this.mentionDAO.fetchMany(
      ctx,
      filter,
      paginator,
    )

    if (error) return [error]
    const mentionsToExport = paginatedElements?.[1] ?? []
    if (!mentionsToExport.length) return [undefined, '']

    let maxThemes = 0
    let maxThemeGroupIDs = 0

    if (mentionsToExport.length > 0) {
      maxThemes = mentionsToExport.reduce(
        (max, m) => Math.max(max, m.themes?.length ?? 0),
        0,
      )
      maxThemeGroupIDs = mentionsToExport.reduce(
        (max, m) => Math.max(max, m.themeGroupIDs?.length ?? 0),
        0,
      )
    }

    const allMentionGroupIds = mentionsToExport.flatMap(
      (m) => m.themeGroupIDs ?? [],
    )
    const uniqueMentionGroupIds = [...new Set(allMentionGroupIds)]
    const themeGroupMap = new Map<number, string>()
    if (uniqueMentionGroupIds.length > 0 && company) {
      const [errorThemeGroups, themeGroupsPaginated] =
        await this.themeGroupDAO.fetchMany(ctx, {
          internalID: { In: uniqueMentionGroupIds },
          companyInternalID: company.internalID,
        })
      if (errorThemeGroups) return [errorThemeGroups]
      const themeGroups = themeGroupsPaginated?.[1] ?? []
      themeGroups.forEach((tg) => themeGroupMap.set(tg.internalID, tg.name))
    }

    const baseHeaders = [
      'Hora do post',
      'Data da menção',
      'Link da menção',
      'Publicação',
      'Nickname',
      'Nome do perfil',
      'Título',
      'Polaridade',
      'Tipo Publicador',
      'Abordagem',
      'Formato',
      'Marca',
      'Alcance',
      'Canal',
      'Curtidas',
      'Comentários',
      'Visualizações',
      'Reações',
      'Compartilhamentos',
      'Total Interações',
      'Porta-vozes',
    ]

    const dynamicThemeHeaders = Array.from(
      { length: maxThemes },
      (_, i) => `Tema ${i + 1}`,
    )
    const dynamicGroupNameHeaders = Array.from(
      { length: maxThemeGroupIDs },
      (_, i) => `Grupo Tema ${i + 1}`,
    )

    const allHeaders = [
      ...baseHeaders,
      ...dynamicThemeHeaders,
      ...dynamicGroupNameHeaders,
    ]

    const excelDataRows = mapMentionsToExcelRows(
      mentionsToExport,
      themeGroupMap,
      maxThemes,
      maxThemeGroupIDs,
    )

    const [errorExcel, excelBuffer] = await generateExcel(
      excelDataRows,
      allHeaders,
    )
    if (errorExcel) return [errorExcel]

    const fileID = this.idGenerator.deterministic(...Object.values(input))
    const fileName = `mentions_${fileID}.xlsx`

    const storageAddInput: StgAddInput = {
      container: Keys.TempStorageBucketName,
      companyID,
      fileID,
      fileName,
      fileContent: excelBuffer,
      mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: excelBuffer.length,
    }
    const [storageError] = await this.storageProvider.add(ctx, storageAddInput)

    if (storageError) return [storageError]

    const storageGetInput: StgGetUrlInput = {
      container: Keys.TempStorageBucketName,
      key: `${companyID}/${fileName}`,
      expires: Keys.MentionsSpreadsheetUrlExpiresInSeconds,
    }
    const [urlError, fileUrl] = await this.storageProvider.getURL(
      ctx,
      storageGetInput,
    )

    if (urlError) return [urlError]
    return [undefined, fileUrl]
  }
}
