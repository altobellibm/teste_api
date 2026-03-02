import {
  Context,
  emptyResult,
  InvalidInputError,
  PromisedResult,
} from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { BrandDAO } from '@/domain/Brand'
import { CompanyDAO } from '@/domain/Company'
import { KeyMessageDAO } from '@/domain/KeyMessage'
import { Mention, MentionDAO } from '@/domain/Mentions'
import { Post, PostDAO, PostThemeDAO, UpdatePostInput } from '@/domain/Post'
import { PostKeyMessageDAO } from '@/domain/PostKeyMessage'
import { ThemeDAO } from '@/domain/Theme'
import { MentionAuditService } from '@/infra/contexts/Mentions/MentionAudit.service'
import { DataSource } from 'typeorm'
import { RoleDAO } from '../../domain/Role'

export type UseCaseInput = {
  companyID: string
  mentionID: string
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
  keyMessageReplacements?: {
    messageOrder: number
  }[]
}

export class UpdateMentionUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly postDAO: PostDAO
  private readonly postThemeDAO: PostThemeDAO
  private readonly themeDAO: ThemeDAO
  private readonly mentionDAO: MentionDAO
  private readonly brandDAO: BrandDAO
  private readonly roleDAO: RoleDAO
  private readonly approachDAO: ApproachDAO
  private readonly keyMessageDAO?: KeyMessageDAO
  private readonly postKeyMessageDAO?: PostKeyMessageDAO
  private readonly auditService: MentionAuditService
  private readonly dataSource: DataSource

  constructor(constructor: {
    companyDAO: CompanyDAO
    postDAO: PostDAO
    postThemeDAO: PostThemeDAO
    themeDAO: ThemeDAO
    mentionDAO: MentionDAO
    brandDAO: BrandDAO
    roleDAO: RoleDAO
    approachDAO: ApproachDAO
    keyMessageDAO?: KeyMessageDAO
    postKeyMessageDAO?: PostKeyMessageDAO
    auditService: MentionAuditService
    dataSource: DataSource
  }) {
    this.companyDAO = constructor.companyDAO
    this.postDAO = constructor.postDAO
    this.postThemeDAO = constructor.postThemeDAO
    this.themeDAO = constructor.themeDAO
    this.mentionDAO = constructor.mentionDAO
    this.brandDAO = constructor.brandDAO
    this.roleDAO = constructor.roleDAO
    this.approachDAO = constructor.approachDAO
    this.keyMessageDAO = constructor.keyMessageDAO
    this.postKeyMessageDAO = constructor.postKeyMessageDAO
    this.auditService = constructor.auditService
    this.dataSource = constructor.dataSource
  }

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<void> {
    const validationError = this.validateInput(input)
    if (validationError) return [validationError]

    const [mentionError, mentionsPaginated] = await this.mentionDAO.fetchMany(
      ctx,
      {
        postID: input.mentionID,
      },
    )
    if (mentionError) return [mentionError]

    const [, mentions] = mentionsPaginated
    if (mentions.length === 0) {
      return [new InvalidInputError('Menção não encontrada')]
    }

    const mention = mentions[0]

    if (input.themeDeletions?.length) {
      const currentThemeCount = mention.themeIDs?.length || 0
      const deleteCount = input.themeDeletions.length
      const addCount = input.themeAdditions?.length || 0
      const finalThemeCount = currentThemeCount - deleteCount + addCount

      if (finalThemeCount < 1) {
        return [
          new InvalidInputError(
            'A menção deve ter pelo menos um tema associado. Não é possível remover todos os temas.',
          ),
        ]
      }
    }

    const [ownerCompanyError, ownerCompany] = await this.companyDAO.fetchOne(
      ctx,
      {
        id: mention.companyID,
      },
    )
    if (ownerCompanyError) return [ownerCompanyError]

    const validationDataOwnershipError = await this.validateDataOwnership(
      ctx,
      input,
    )
    if (validationDataOwnershipError) return [validationDataOwnershipError]

    let brandInternalID: number | undefined
    if (input.brandID) {
      const [brandError, brandsPaginated] = await this.brandDAO.fetchMany(ctx, {
        id: input.brandID,
        companyInternalID: ownerCompany.internalID,
      })
      if (brandError) return [brandError]

      const [, brands] = brandsPaginated
      if (brands.length === 0) {
        return [new InvalidInputError('Marca não encontrada para esta empresa')]
      }
      brandInternalID = brands[0].internalID
    } else {
      brandInternalID = mention.brandInternalID
    }

    const postUpdateError = await this.handlePostUpdate(
      ctx,
      input,
      ownerCompany.internalID,
    )
    if (postUpdateError) return [postUpdateError]

    if (input.themeDeletions?.length) {
      for (const deletion of input.themeDeletions) {
        const themeIndex =
          mention.themeIDs?.indexOf(deletion.themeInternalID) ?? -1
        const themeName =
          themeIndex >= 0 && mention.themes ?
            mention.themes[themeIndex]
          : `Tema ${deletion.themeInternalID}`

        const [deleteError] = await this.postThemeDAO.delete(ctx, {
          postID: input.mentionID,
          brandInternalID: brandInternalID!,
          companyInternalID: ownerCompany.internalID,
          themeInternalID: deletion.themeInternalID,
        })
        if (deleteError) return [deleteError]

        const user = this.getUserInfo(ctx)
        if (user) {
          await this.auditService.logThemeRemoved(
            ctx,
            input.mentionID,
            ownerCompany.internalID,
            deletion.themeInternalID,
            brandInternalID!,
            themeName,
            user,
          )
        }
      }
    }

    const themeUpdateError = await this.handleThemeUpdates(
      ctx,
      input,
      ownerCompany.internalID,
      brandInternalID!,
      mention,
    )
    if (themeUpdateError) return [themeUpdateError]

    const themeAdditionError = await this.handleThemeAdditions(
      ctx,
      input,
      ownerCompany.internalID,
      brandInternalID!,
      mention,
      ownerCompany.internalID,
    )
    if (themeAdditionError) return [themeAdditionError]

    if (input.keyMessageReplacements) {
      const keyMessageError = await this.handleKeyMessageReplacements(
        ctx,
        input,
        ownerCompany.internalID,
      )
      if (keyMessageError) return [keyMessageError]
    }

    return emptyResult
  }

  private async validateDataOwnership(
    ctx: Context,
    input: UseCaseInput,
  ): Promise<InvalidInputError | null> {
    if (input.roleInternalID) {
      const [roleError, rolesPaginated] = await this.roleDAO.fetchMany(
        ctx,
        {
          id: input.roleInternalID,
        },
        {
          limit: 10000,
          offset: 0,
          order: {
            name: 'ASC',
          },
        },
      )
      if (roleError) return roleError

      const [, roles] = rolesPaginated
      if (roles.length === 0) {
        return new InvalidInputError('Papel não encontrado para esta empresa')
      }
    }

    if (input.approachInternalID) {
      const [approachError, approachesPaginated] =
        await this.approachDAO.fetchMany(ctx, {
          internalID: input.approachInternalID,
        })
      if (approachError) return approachError

      const [, approaches] = approachesPaginated
      if (approaches.length === 0) {
        return new InvalidInputError(
          'Abordagem não encontrada para esta empresa',
        )
      }
    }

    if (
      input.themeUpdates?.length ||
      input.themeAdditions?.length ||
      input.themeDeletions?.length
    ) {
      const [mentionError, mentionsPaginated] = await this.mentionDAO.fetchMany(
        ctx,
        {
          postID: input.mentionID,
        },
      )
      if (mentionError) return mentionError

      const [, mentions] = mentionsPaginated
      if (mentions.length === 0) {
        return new InvalidInputError('Menção não encontrada')
      }

      const mention = mentions[0]
      const [mentionCompanyError, mentionCompany] =
        await this.companyDAO.fetchOne(ctx, {
          id: mention.companyID,
        })
      if (mentionCompanyError) return mentionCompanyError

      const allThemeIDs = [
        ...(input.themeUpdates?.map((t) => t.newThemeInternalID) || []),
        ...(input.themeAdditions?.map((t) => t.themeInternalID) || []),
        ...(input.themeDeletions?.map((t) => t.themeInternalID) || []),
      ]

      for (const themeID of allThemeIDs) {
        const [themeError, themesPaginated] = await this.themeDAO.fetchMany(
          ctx,
          {
            internalID: themeID,
            companyInternalID: mentionCompany.internalID,
          },
        )
        if (themeError) return themeError

        const [, themes] = themesPaginated
        if (themes.length === 0) {
          return new InvalidInputError(
            `Tema ${themeID} não encontrado para esta empresa`,
          )
        }
      }
    }

    return null
  }

  private validateInput(input: UseCaseInput): InvalidInputError | null {
    const {
      polarityInternalID,
      roleInternalID,
      approachInternalID,
      themeUpdates,
      themeAdditions,
      themeDeletions,
    } = input
    if (
      !polarityInternalID &&
      !roleInternalID &&
      !approachInternalID &&
      (!themeUpdates || !themeUpdates?.length) &&
      (!themeAdditions || !themeAdditions?.length) &&
      (!themeDeletions || !themeDeletions?.length)
    ) {
      return new InvalidInputError('input está vazio!')
    }
    return null
  }

  private async handlePostUpdate(
    ctx: Context,
    input: UseCaseInput,
    companyInternalID: number,
  ): Promise<InvalidInputError | null> {
    const updatePostInput = this.buildPostUpdateInput(input, companyInternalID)

    if (!this.shouldUpdatePost(updatePostInput)) {
      return null
    }

    const result = await this.dataSource.query<Post[]>(
      `SELECT idpolaridade as "polarityInternalID", 
              idpapel as "roleInternalID", 
              idabordagem as "approachInternalID"
       FROM fpost 
       WHERE idpost = $1 AND idempresa = $2`,
      [input.mentionID, companyInternalID],
    )

    const oldPost = result?.[0]
    if (!oldPost) {
      return new InvalidInputError('Post não encontrado')
    }

    const oldValues: Record<string, unknown> = {}
    const newValues: Record<string, unknown> = {}

    if (
      input.polarityInternalID !== undefined &&
      oldPost.polarityInternalID !== input.polarityInternalID
    ) {
      oldValues.idpolaridade = oldPost.polarityInternalID
      newValues.idpolaridade = input.polarityInternalID
    }

    if (
      input.roleInternalID !== undefined &&
      oldPost.roleInternalID !== input.roleInternalID
    ) {
      oldValues.idpapel = oldPost.roleInternalID
      newValues.idpapel = input.roleInternalID
    }

    if (
      input.approachInternalID !== undefined &&
      oldPost.approachInternalID !== input.approachInternalID
    ) {
      oldValues.idabordagem = oldPost.approachInternalID
      newValues.idabordagem = input.approachInternalID
    }

    const [error] = await this.postDAO.update(ctx, updatePostInput)
    if (error) {
      return error
    }

    const user = this.getUserInfo(ctx)
    if (user && Object.keys(newValues).length > 0) {
      await this.auditService.logPostFieldsUpdated(
        ctx,
        input.mentionID,
        companyInternalID,
        oldValues,
        newValues,
        user,
      )
    }

    return null
  }

  private buildPostUpdateInput(
    input: UseCaseInput,
    companyInternalID: number,
  ): UpdatePostInput {
    return {
      id: input.mentionID,
      companyInternalID,
      ...(input.polarityInternalID && {
        polarityInternalID: input.polarityInternalID,
      }),
      ...(input.roleInternalID && { roleInternalID: input.roleInternalID }),
      ...(input.approachInternalID && {
        approachInternalID: input.approachInternalID,
      }),
    }
  }

  private shouldUpdatePost(updateInput: UpdatePostInput): boolean {
    return (
      !!updateInput.polarityInternalID ||
      !!updateInput.roleInternalID ||
      !!updateInput.approachInternalID
    )
  }

  private async handleThemeUpdates(
    ctx: Context,
    input: UseCaseInput,
    companyInternalID: number,
    brandInternalID: number,
    mention: Mention,
  ): Promise<InvalidInputError | null> {
    if (!input.themeUpdates?.length) return null

    for (const update of input.themeUpdates) {
      const [newThemeError, newThemesPaginated] = await this.themeDAO.fetchMany(
        ctx,
        {
          internalID: update.newThemeInternalID,
          companyInternalID,
        },
      )
      if (newThemeError) return newThemeError
      const [, newThemes] = newThemesPaginated

      if (newThemes.length === 0) {
        return new InvalidInputError(
          `Novo tema com ID ${update.newThemeInternalID} não encontrado`,
        )
      }

      const oldThemeIndex =
        mention.themeIDs?.indexOf(update.oldThemeInternalID) ?? -1
      const oldThemeName =
        oldThemeIndex >= 0 && mention.themes ?
          mention.themes[oldThemeIndex]
        : `Tema ${update.oldThemeInternalID}`

      const [deleteError] = await this.postThemeDAO.delete(ctx, {
        postID: input.mentionID,
        brandInternalID,
        companyInternalID,
        themeInternalID: update.oldThemeInternalID,
      })
      if (deleteError) return deleteError

      const user = this.getUserInfo(ctx)
      if (user) {
        await this.auditService.logThemeRemoved(
          ctx,
          input.mentionID,
          companyInternalID,
          update.oldThemeInternalID,
          brandInternalID,
          oldThemeName,
          user,
        )
      }

      const [createError] = await this.postThemeDAO.create(ctx, {
        postID: input.mentionID,
        brandInternalID,
        companyInternalID,
        themeInternalID: update.newThemeInternalID,
      })
      if (createError) return createError

      if (user) {
        await this.auditService.logThemeAdded(
          ctx,
          input.mentionID,
          companyInternalID,
          update.newThemeInternalID,
          brandInternalID,
          newThemes[0].value,
          user,
        )
      }
    }
    return null
  }

  private async handleThemeAdditions(
    ctx: Context,
    input: UseCaseInput,
    companyInternalID: number,
    brandInternalID: number,
    mention: Mention,
    ownerCompanyInternalID: number,
  ): Promise<InvalidInputError | null> {
    if (!input.themeAdditions?.length) return null

    for (const addition of input.themeAdditions) {
      const [themeError, themesPaginated] = await this.themeDAO.fetchMany(ctx, {
        internalID: addition.themeInternalID,
        companyInternalID,
        brandInternalID: brandInternalID,
      })
      if (themeError) return themeError
      const [, themes] = themesPaginated

      if (themes.length === 0) {
        return new InvalidInputError(
          `Tema com ID ${addition.themeInternalID} não encontrado`,
        )
      }

      const theme = themes[0]
      if (theme.themeGroupInternalID !== addition.themeGroupInternalID) {
        return new InvalidInputError(
          `Tema com ID ${addition.themeInternalID} não pertence ao grupo ${addition.themeGroupInternalID}`,
        )
      }

      const alreadyHasTheme =
        mention.themeIDs?.includes(addition.themeInternalID) ?? false
      if (alreadyHasTheme) {
        continue
      }

      const [addError] = await this.postThemeDAO.create(ctx, {
        postID: input.mentionID,
        brandInternalID,
        companyInternalID,
        themeInternalID: addition.themeInternalID,
      })
      if (addError) return addError

      const user = this.getUserInfo(ctx)
      if (user) {
        await this.auditService.logThemeAdded(
          ctx,
          input.mentionID,
          ownerCompanyInternalID,
          addition.themeInternalID,
          brandInternalID,
          theme.value,
          user,
        )
      }
    }
    return null
  }

  private async handleKeyMessageReplacements(
    ctx: Context,
    input: UseCaseInput,
    companyInternalID: number,
  ): Promise<InvalidInputError | null> {
    if (!this.postKeyMessageDAO || !this.keyMessageDAO) {
      return new InvalidInputError(
        'Suporte a mensagens-chave não está disponível',
      )
    }

    if (!input.keyMessageReplacements?.length) return null

    const [deleteError] = await this.postKeyMessageDAO.deleteAllForPost(
      ctx,
      companyInternalID,
      input.mentionID,
    )
    if (deleteError) return deleteError

    const user = this.getUserInfo(ctx)

    for (const replacement of input.keyMessageReplacements) {
      const [keyMessageError, keyMessagesPaginated] =
        await this.keyMessageDAO.fetchMany(ctx, {
          companyInternalID,
          messageOrder: replacement.messageOrder,
          endDate: null,
        })
      if (keyMessageError) return keyMessageError

      const [, keyMessages] = keyMessagesPaginated
      if (keyMessages.length === 0) {
        return new InvalidInputError(
          `Mensagem-chave com order ${replacement.messageOrder} não encontrada ou não está ativa`,
        )
      }

      const [addError] = await this.postKeyMessageDAO.save(ctx, {
        postID: input.mentionID,
        companyInternalID,
        messageOrder: replacement.messageOrder,
      })
      if (addError) return addError

      if (user) {
        await this.auditService.logKeyMessageAdded(
          ctx,
          input.mentionID,
          companyInternalID,
          replacement.messageOrder,
          user,
        )
      }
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
