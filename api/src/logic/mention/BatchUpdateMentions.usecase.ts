import {
  Context,
  emptyResult,
  InvalidInputError,
  PromisedResult,
} from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { Mention, MentionDAO } from '@/domain/Mentions'
import { PostDAO, PostThemeDAO } from '@/domain/Post'
import { PostKeyMessageDAO } from '@/domain/PostKeyMessage'
import { RoleDAO } from '@/domain/Role'
import { ThemeDAO } from '@/domain/Theme'
import { MentionAuditService } from '@/infra/contexts/Mentions/MentionAudit.service'
import { DataSource } from 'typeorm'
import {
  UseCaseInput as UpdateMentionInput,
  UpdateMentionUseCase,
} from './UpdateMention.usecase'

export type BatchUpdateInput = {
  companyID: string
  mentionIds: string[]
  updates: {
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
    themeReplacements?: {
      themeGroupInternalID: number
      themeInternalID: number
    }[]
    keyMessageAdditions?: {
      messageOrder: number
    }[]
    keyMessageDeletions?: {
      messageOrder: number
    }[]
  }
}

export class BatchUpdateMentionsUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly mentionDAO: MentionDAO
  private readonly postDAO: PostDAO
  private readonly postThemeDAO: PostThemeDAO
  private readonly themeDAO: ThemeDAO
  private readonly brandDAO: BrandDAO
  private readonly roleDAO: RoleDAO
  private readonly approachDAO: ApproachDAO
  private readonly postKeyMessageDAO: PostKeyMessageDAO
  private readonly auditService: MentionAuditService
  private readonly dataSource: DataSource

  constructor(dependencies: {
    companyDAO: CompanyDAO
    mentionDAO: MentionDAO
    postDAO: PostDAO
    postThemeDAO: PostThemeDAO
    themeDAO: ThemeDAO
    brandDAO: BrandDAO
    roleDAO: RoleDAO
    approachDAO: ApproachDAO
    postKeyMessageDAO: PostKeyMessageDAO
    auditService: MentionAuditService
    dataSource: DataSource
  }) {
    this.companyDAO = dependencies.companyDAO
    this.mentionDAO = dependencies.mentionDAO
    this.postDAO = dependencies.postDAO
    this.postThemeDAO = dependencies.postThemeDAO
    this.themeDAO = dependencies.themeDAO
    this.brandDAO = dependencies.brandDAO
    this.roleDAO = dependencies.roleDAO
    this.approachDAO = dependencies.approachDAO
    this.postKeyMessageDAO = dependencies.postKeyMessageDAO
    this.auditService = dependencies.auditService
    this.dataSource = dependencies.dataSource
  }

  async execute(ctx: Context, input: BatchUpdateInput): PromisedResult<void> {
    const validationError = this.validateInput(input)
    if (validationError) return [validationError]

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const mentionData = input.mentionIds.map((compositeId) => {
      const [postID, brandInternalID] = compositeId.split('_')
      return { postID, brandInternalID: parseInt(brandInternalID, 10) }
    })

    const postIDs = mentionData.map((m) => m.postID)

    const [mentionsError, mentionsPaginated] = await this.mentionDAO.fetchMany(
      ctx,
      {
        postID: { In: postIDs },
      },
    )
    if (mentionsError) return [mentionsError]

    const [, allMentions] = mentionsPaginated
    if (allMentions.length === 0) {
      return [
        new InvalidInputError(
          'Nenhuma menção encontrada com os IDs fornecidos',
        ),
      ]
    }

    const filteredMentions = allMentions.filter((mention) =>
      mentionData.some(
        (md) =>
          md.postID === mention.postID &&
          md.brandInternalID === mention.brandInternalID,
      ),
    )

    if (filteredMentions.length === 0) {
      return [
        new InvalidInputError(
          'Nenhuma menção encontrada com os IDs compostos fornecidos',
        ),
      ]
    }

    const businessRulesValidationError = this.validateBusinessRules(
      filteredMentions,
      input.updates,
    )
    if (businessRulesValidationError) return [businessRulesValidationError]

    for (const mentionData of filteredMentions) {
      const updateUseCase = new UpdateMentionUseCase({
        companyDAO: this.companyDAO,
        postDAO: this.postDAO,
        postThemeDAO: this.postThemeDAO,
        themeDAO: this.themeDAO,
        mentionDAO: this.mentionDAO,
        brandDAO: this.brandDAO,
        roleDAO: this.roleDAO,
        approachDAO: this.approachDAO,
        auditService: this.auditService,
        dataSource: this.dataSource,
      })

      let updateInput: UpdateMentionInput = {
        companyID: input.companyID,
        mentionID: mentionData.postID,
        brandID: mentionData.brandID,
        polarityInternalID: input.updates.polarityInternalID,
        roleInternalID: input.updates.roleInternalID,
        approachInternalID: input.updates.approachInternalID,
        themeUpdates: input.updates.themeUpdates,
        themeAdditions: input.updates.themeAdditions,
        themeDeletions: input.updates.themeDeletions,
      }

      if (input.updates.themeReplacements?.length) {
        updateInput = {
          ...updateInput,
          themeDeletions:
            mentionData.themeIDs?.map((themeID) => ({
              themeInternalID: themeID,
            })) || [],
          themeAdditions: input.updates.themeReplacements,
        }
      }

      const hasUpdateMentionOperations = Boolean(
        updateInput.polarityInternalID ||
          updateInput.roleInternalID ||
          updateInput.approachInternalID ||
          updateInput.themeUpdates?.length ||
          updateInput.themeAdditions?.length ||
          updateInput.themeDeletions?.length,
      )

      if (hasUpdateMentionOperations) {
        const [updateError] = await updateUseCase.execute(ctx, updateInput)
        if (updateError) return [updateError]
      }

      const user = this.getUserInfo(ctx)

      if (input.updates.keyMessageDeletions?.length) {
        for (const deletion of input.updates.keyMessageDeletions) {
          const [deleteError] = await this.postKeyMessageDAO.delete(
            ctx,
            company.internalID,
            mentionData.postID,
            deletion.messageOrder,
          )
          if (deleteError) return [deleteError]

          if (user) {
            await this.auditService.logKeyMessageRemoved(
              ctx,
              mentionData.postID,
              company.internalID,
              deletion.messageOrder,
              user,
            )
          }
        }
      }

      if (input.updates.keyMessageAdditions?.length) {
        const [deleteAllError] = await this.postKeyMessageDAO.deleteAllForPost(
          ctx,
          company.internalID,
          mentionData.postID,
        )
        if (deleteAllError) return [deleteAllError]

        for (const addition of input.updates.keyMessageAdditions) {
          const [saveError] = await this.postKeyMessageDAO.save(ctx, {
            companyInternalID: company.internalID,
            postID: mentionData.postID,
            messageOrder: addition.messageOrder,
          })
          if (saveError) return [saveError]

          if (user) {
            await this.auditService.logKeyMessageAdded(
              ctx,
              mentionData.postID,
              company.internalID,
              addition.messageOrder,
              user,
            )
          }
        }
      }
    }

    return emptyResult
  }

  private validateInput(input: BatchUpdateInput): InvalidInputError | null {
    if (!input.mentionIds || input.mentionIds.length === 0) {
      return new InvalidInputError(
        'Lista de IDs de menções não pode estar vazia',
      )
    }

    if (!input.updates) {
      return new InvalidInputError('Dados de atualização são obrigatórios')
    }

    const hasUpdates = Boolean(
      input.updates.polarityInternalID ||
        input.updates.roleInternalID ||
        input.updates.approachInternalID ||
        input.updates.themeUpdates?.length ||
        input.updates.themeAdditions?.length ||
        input.updates.themeDeletions?.length ||
        input.updates.themeReplacements?.length ||
        input.updates.keyMessageAdditions?.length ||
        input.updates.keyMessageDeletions?.length,
    )

    if (!hasUpdates) {
      return new InvalidInputError(
        'Pelo menos um campo deve ser fornecido para atualização',
      )
    }

    return null
  }

  private validateBusinessRules(
    mentions: Mention[],
    updates: BatchUpdateInput['updates'],
  ): InvalidInputError | null {
    const uniqueCompanyIds = [...new Set(mentions.map((m) => m.companyID))]
    const uniqueBrandIds = [...new Set(mentions.map((m) => m.brandID))]
    const hasMultipleCompanies = uniqueCompanyIds.length > 1

    const multiCompanyError = this.validateMultiCompanyRestrictions(
      hasMultipleCompanies,
      updates,
    )
    if (multiCompanyError) return multiCompanyError

    const themeOperationsError = this.validateThemeOperations(
      uniqueBrandIds,
      updates,
    )
    if (themeOperationsError) return themeOperationsError

    return null
  }

  private validateMultiCompanyRestrictions(
    hasMultipleCompanies: boolean,
    updates: BatchUpdateInput['updates'],
  ): InvalidInputError | null {
    if (!hasMultipleCompanies) return null

    if (updates.roleInternalID) {
      return new InvalidInputError(
        'Não é possível editar papel quando as menções selecionadas pertencem a empresas diferentes',
      )
    }

    if (updates.approachInternalID) {
      return new InvalidInputError(
        'Não é possível editar abordagem quando as menções selecionadas pertencem a empresas diferentes',
      )
    }

    return null
  }

  private validateThemeOperations(
    uniqueBrandIds: string[],
    updates: BatchUpdateInput['updates'],
  ): InvalidInputError | null {
    const hasThemeOperations = Boolean(
      updates.themeUpdates?.length ||
        updates.themeAdditions?.length ||
        updates.themeDeletions?.length ||
        updates.themeReplacements?.length,
    )

    if (!hasThemeOperations) return null

    if (uniqueBrandIds.length > 1) {
      return new InvalidInputError(
        'Não é possível editar temas quando as menções selecionadas pertencem a marcas diferentes',
      )
    }

    if (
      updates.brandID &&
      uniqueBrandIds.length === 1 &&
      uniqueBrandIds[0] !== updates.brandID
    ) {
      return new InvalidInputError(
        'O brandID fornecido não corresponde às menções selecionadas',
      )
    }

    if (!updates.brandID && uniqueBrandIds.length === 1) {
      updates.brandID = uniqueBrandIds[0]
    }

    return null
  }

  private getUserInfo(ctx: Context): { id: string; name: string } | null {
    const userId = ctx.session?.userID
    const userName = ctx.session?.user?.name

    if (!userId || !userName) {
      return null
    }

    return { id: userId, name: userName }
  }
}
