import {
  Context,
  emptyResult,
  InvalidInputError,
  PromisedResult,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { KeyMessageDAO } from '@/domain/KeyMessage'
import { PostKeyMessageDAO } from '@/domain/PostKeyMessage'

export type AddKeyMessageInput = {
  companyID: string
  postID: string
  messageOrder: number
}

export class AddKeyMessageToMentionUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly keyMessageDAO: KeyMessageDAO
  private readonly postKeyMessageDAO: PostKeyMessageDAO

  constructor(dependencies: {
    companyDAO: CompanyDAO
    keyMessageDAO: KeyMessageDAO
    postKeyMessageDAO: PostKeyMessageDAO
  }) {
    this.companyDAO = dependencies.companyDAO
    this.keyMessageDAO = dependencies.keyMessageDAO
    this.postKeyMessageDAO = dependencies.postKeyMessageDAO
  }

  async execute(ctx: Context, input: AddKeyMessageInput): PromisedResult<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [keyMessageError, keyMessagesPaginated] =
      await this.keyMessageDAO.fetchMany(ctx, {
        companyInternalID: company.internalID,
        messageOrder: input.messageOrder,
        endDate: null,
      })
    if (keyMessageError) return [keyMessageError]

    const [, keyMessages] = keyMessagesPaginated
    if (keyMessages.length === 0) {
      return [
        new InvalidInputError(
          'Mensagem chave não encontrada ou não está ativa',
        ),
      ]
    }

    const [existingError, existingPaginated] =
      await this.postKeyMessageDAO.fetchMany(ctx, {
        companyInternalID: company.internalID,
        postID: input.postID,
        messageOrder: input.messageOrder,
      })
    if (existingError) return [existingError]

    const [, existing] = existingPaginated
    if (existing.length > 0) {
      return [
        new InvalidInputError(
          'Esta mensagem-chave já está associada a esta menção',
        ),
      ]
    }

    const postKeyMessage = {
      companyInternalID: company.internalID,
      postID: input.postID,
      messageOrder: input.messageOrder,
    }

    const [saveError] = await this.postKeyMessageDAO.save(ctx, postKeyMessage)

    return saveError ? [saveError] : emptyResult
  }
}
