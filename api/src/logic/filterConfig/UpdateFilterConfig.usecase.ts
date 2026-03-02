import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { FilterConfig, FilterConfigDAO } from '@/domain/FilterConfig'

export type UpdateFilterConfigInput = {
  userID: string
  companyID: string
  configID: string
  name?: string
  parameters?: Record<string, any>
}

export class UpdateFilterConfigUseCase {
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
    input: UpdateFilterConfigInput,
  ): PromisedResult<FilterConfig> {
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

    const updates: Partial<FilterConfig> = {}
    if (input.name !== undefined) updates.name = input.name
    if (input.parameters !== undefined) updates.parameters = input.parameters

    const [error, updatedConfig] = await this.filterConfigDAO.update(
      ctx,
      input.configID,
      updates,
    )

    if (error) return [error]
    return [undefined, updatedConfig]
  }
}
