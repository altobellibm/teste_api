import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { PostKeyMessage, PostKeyMessageDAO } from '@/domain/PostKeyMessage'

export type GetMentionKeyMessagesInput = {
  companyID: string
  postIDs: string[]
}

export class GetMentionKeyMessagesUseCase {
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
    input: GetMentionKeyMessagesInput,
  ): PromisedResult<PostKeyMessage[]> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    return this.postKeyMessageDAO.fetchByPostIDs(
      ctx,
      company.internalID,
      input.postIDs,
    )
  }
}
