import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { FilterConfig, FilterConfigDAO } from '@/domain/FilterConfig'

export type GetFilterConfigInput = {
  userID: string
  companyID: string
  configID: string
}

export class GetFilterConfigUseCase {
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
    input: GetFilterConfigInput,
  ): PromisedResult<FilterConfig> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [error, config] = await this.filterConfigDAO.fetchOne(ctx, {
      id: input.configID,
      userID: input.userID,
      companyID: input.companyID,
    })

    if (error) return [error]
    return [undefined, config]
  }
}
