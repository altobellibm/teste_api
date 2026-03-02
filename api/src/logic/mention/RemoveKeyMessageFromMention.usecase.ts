import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { PostKeyMessageDAO } from '@/domain/PostKeyMessage'

export type RemoveKeyMessageInput = {
  companyID: string
  postID: string
  messageOrder: number
}

export class RemoveKeyMessageFromMentionUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly postKeyMessageDAO: PostKeyMessageDAO

  constructor(dependencies: {
    companyDAO: CompanyDAO
    postKeyMessageDAO: PostKeyMessageDAO
  }) {
    this.companyDAO = dependencies.companyDAO
    this.postKeyMessageDAO = dependencies.postKeyMessageDAO
  }

  async execute(
    ctx: Context,
    input: RemoveKeyMessageInput,
  ): PromisedResult<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    return this.postKeyMessageDAO.delete(
      ctx,
      company.internalID,
      input.postID,
      input.messageOrder,
    )
  }
}
