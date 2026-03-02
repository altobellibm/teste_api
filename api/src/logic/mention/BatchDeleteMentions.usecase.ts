import {
  Context,
  emptyResult,
  InvalidInputError,
  PromisedResult,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { MentionDAO } from '@/domain/Mentions'
import { PostDAO, PostThemeDAO } from '@/domain/Post'

export type BatchDeleteInput = {
  companyID: string
  mentionIds: string[]
}

type MentionIdentifier = {
  postID: string
  brandInternalID: number
}

export class BatchDeleteMentionsUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly postDAO: PostDAO
  private readonly postThemeDAO: PostThemeDAO
  private readonly mentionDAO: MentionDAO

  constructor(dependencies: {
    companyDAO: CompanyDAO
    postDAO: PostDAO
    postThemeDAO: PostThemeDAO
    mentionDAO: MentionDAO
  }) {
    this.companyDAO = dependencies.companyDAO
    this.postDAO = dependencies.postDAO
    this.postThemeDAO = dependencies.postThemeDAO
    this.mentionDAO = dependencies.mentionDAO
  }

  async execute(ctx: Context, input: BatchDeleteInput): PromisedResult<void> {
    const validationError = this.validateInput(input)
    if (validationError) return [validationError]

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const parsedIds = this.parseMentionIds(input.mentionIds)
    if (!parsedIds) {
      return [
        new InvalidInputError(
          'IDs de menções devem estar no formato uuid_brandInternalID',
        ),
      ]
    }

    for (const { postID, brandInternalID } of parsedIds) {
      const [mentionsError, mentionsPaginated] =
        await this.mentionDAO.fetchMany(ctx, {
          postID,
          brandInternalID,
          companyID: input.companyID,
        })
      if (mentionsError) return [mentionsError]

      const [, mentions] = mentionsPaginated
      if (mentions.length === 0) continue

      const mention = mentions[0]
      const allBrandsForPost = await this.getAllBrandsForPost(
        ctx,
        input.companyID,
        postID,
      )

      if (allBrandsForPost.length <= 1) {
        const [deleteError] = await this.postDAO.delete(
          ctx,
          company.internalID,
          postID,
        )
        if (deleteError) return [deleteError]
      } else {
        if (!mention.themeIDs || mention.themeIDs.length === 0) {
          continue
        }

        for (const themeID of mention.themeIDs) {
          const [deleteThemeError] = await this.postThemeDAO.delete(ctx, {
            postID,
            companyInternalID: company.internalID,
            brandInternalID,
            themeInternalID: themeID,
          })
          if (deleteThemeError) return [deleteThemeError]
        }
      }
    }

    return emptyResult
  }

  private parseMentionIds(mentionIds: string[]): MentionIdentifier[] | null {
    try {
      return mentionIds.map((id) => {
        const parts = id.split('_')
        if (parts.length !== 2) throw new Error('Invalid format')

        const postID = parts[0]
        const brandInternalID = parseInt(parts[1], 10)

        if (isNaN(brandInternalID)) throw new Error('Invalid brandInternalID')

        return { postID, brandInternalID }
      })
    } catch {
      return null
    }
  }

  private async getAllBrandsForPost(
    ctx: Context,
    companyID: string,
    postID: string,
  ): Promise<number[]> {
    const [error, mentionsPaginated] = await this.mentionDAO.fetchMany(ctx, {
      postID,
      companyID,
    })

    if (error || !mentionsPaginated) return []

    const [, mentions] = mentionsPaginated
    const brandSet = new Set<number>()

    for (const mention of mentions) {
      if (mention.brandInternalID) {
        brandSet.add(mention.brandInternalID)
      }
    }

    return Array.from(brandSet)
  }

  private validateInput(input: BatchDeleteInput): InvalidInputError | null {
    if (!input.mentionIds || input.mentionIds.length === 0) {
      return new InvalidInputError(
        'Lista de IDs de menções não pode estar vazia',
      )
    }

    if (!input.companyID) {
      return new InvalidInputError('ID da empresa é obrigatório')
    }

    return null
  }
}
