import {
  Context,
  InvalidInputError,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { MentionDAO } from '@/domain/Mentions'
import { PostThemeDAO } from '@/domain/Post'
import { ThemeDAO } from '@/domain/Theme'
import { ThemeGroupDAO } from '@/domain/ThemeGroup'

export type DeleteThemeAssociationInput = {
  companyID: string
  mentionID: string
  themeID: number
  brandID: number
}

export class DeleteThemeAssociationUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly mentionDAO: MentionDAO
  private readonly postThemeDAO: PostThemeDAO
  private readonly themeDAO: ThemeDAO
  private readonly themeGroupDAO: ThemeGroupDAO

  constructor(constructor: {
    companyDAO: CompanyDAO
    mentionDAO: MentionDAO
    postThemeDAO: PostThemeDAO
    themeDAO: ThemeDAO
    themeGroupDAO: ThemeGroupDAO
  }) {
    this.companyDAO = constructor.companyDAO
    this.mentionDAO = constructor.mentionDAO
    this.postThemeDAO = constructor.postThemeDAO
    this.themeDAO = constructor.themeDAO
    this.themeGroupDAO = constructor.themeGroupDAO
  }

  async execute(
    ctx: Context,
    input: DeleteThemeAssociationInput,
  ): PromisedResult<void> {
    const { companyID, mentionID, themeID, brandID } = input

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) return [companyError]

    const [mentionsError, mentionsPaginated] = await this.mentionDAO.fetchMany(
      ctx,
      {
        postID: mentionID,
        brandInternalID: brandID,
        companyID,
      },
    )
    if (mentionsError) return [mentionsError]

    const [, mentions] = mentionsPaginated
    if (mentions.length === 0) {
      return [new ResourceNotFoundError('Menção não encontrada')]
    }
    const mention = mentions[0]

    const themeCount = mention.themeIDs?.length || 0
    if (themeCount <= 1) {
      return [
        new InvalidInputError(
          'Não é possível remover o último tema da menção. A menção deve ter pelo menos um tema associado.',
        ),
      ]
    }

    const [themesError, themesPaginated] = await this.themeDAO.fetchMany(ctx, {
      companyInternalID: company.internalID,
      internalID: themeID,
    })
    if (themesError) return [themesError]
    const [, themes] = themesPaginated
    if (!themes.length)
      return [new ResourceNotFoundError('Tema não encontrado')]
    const theme = themes.filter((t) => t.brandInternalID === brandID)[0]
    if (!theme)
      return [new ResourceNotFoundError('Tema não encontrado na marca')]

    return this.postThemeDAO.delete(ctx, {
      postID: mentionID,
      companyInternalID: company.internalID,
      brandInternalID: mention.brandInternalID,
      themeInternalID: themeID,
    })
  }
}
