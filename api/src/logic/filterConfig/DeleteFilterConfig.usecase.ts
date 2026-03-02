import { Context, emptyResult, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { FilterConfigDAO } from '@/domain/FilterConfig'

export type DeleteFilterConfigInput = {
  userID: string
  companyID: string
  configID: string
}

export class DeleteFilterConfigUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly filterConfigDAO: FilterConfigDAO

  constructor(dependencies: {
    companyDAO: CompanyDAO
    filterConfigDAO: FilterConfigDAO
  }) {
    this.companyDAO = dependencies.companyDAO
    this.filterConfigDAO = dependencies.filterConfigDAO
  }

  async execute(
    ctx: Context,
    input: DeleteFilterConfigInput,
  ): PromisedResult<void> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [fetchError] = await this.filterConfigDAO.fetchOne(ctx, {
      id: input.configID,
      userID: input.userID,
      companyID: input.companyID,
    })
    if (fetchError) return [fetchError]

    const [error] = await this.filterConfigDAO.delete(ctx, input.configID)
    if (error) return [error]

    return emptyResult
  }
}
