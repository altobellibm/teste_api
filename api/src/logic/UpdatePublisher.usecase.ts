import { Context, emptyResult, PromisedResult } from '@/domain'

import { CompanyDAO } from '@/domain/Company'

import { PublisherDAO } from '@/domain/Publisher'

interface UpdatePublisherInput {
  companyID: string
  publisherID: string
  weight?: number
  minFollowers?: number
  maxFollowers?: number
}

export class UpdatePublisherUseCase {
  constructor(
    private readonly companyDAO: CompanyDAO,
    private readonly publisherDAO: PublisherDAO,
  ) {}

  async execute(
    ctx: Context,
    input: UpdatePublisherInput,
  ): PromisedResult<void> {
    const { companyID, publisherID, weight, maxFollowers, minFollowers } = input

    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })

    if (fetchCompanyError) return [fetchCompanyError]

    const [fetchPublisherError, publisher] = await this.publisherDAO.fetchOne(
      ctx,
      {
        id: publisherID,
        companyInternalID: company.internalID,
      },
    )

    if (fetchPublisherError) return [fetchPublisherError]

    const [updateError] = await this.publisherDAO.update(ctx, {
      ...publisher,
      weight: weight ?? publisher.weight,
      maxFollowers: maxFollowers ?? publisher.maxFollowers,
      minFollowers: minFollowers ?? publisher.minFollowers,
    })

    if (updateError) return [updateError]

    return emptyResult
  }
}
