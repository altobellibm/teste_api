import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  FilterConfig,
  FilterConfigDAO,
  FilterConfigType,
} from '@/domain/FilterConfig'
import { IDGenerator } from '@/logic/shared'

export type CreateFilterConfigInput = {
  userID: string
  companyID: string
  name: string
  type: FilterConfigType
  parameters: Record<string, any>
}

export class CreateFilterConfigUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly filterConfigDAO: FilterConfigDAO
  private readonly idGenerator: IDGenerator

  constructor(dependencies: {
    companyDAO: CompanyDAO
    filterConfigDAO: FilterConfigDAO
    idGenerator: IDGenerator
  }) {
    this.companyDAO = dependencies.companyDAO
    this.filterConfigDAO = dependencies.filterConfigDAO
    this.idGenerator = dependencies.idGenerator
  }

  async execute(
    ctx: Context,
    input: CreateFilterConfigInput,
  ): PromisedResult<FilterConfig> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const filterConfig: FilterConfig = {
      id: this.idGenerator.deterministic(
        input.userID,
        input.companyID,
        input.name,
        input.type,
      ),
      userID: input.userID,
      companyID: input.companyID,
      name: input.name,
      type: input.type,
      created: new Date(),
      updated: new Date(),
      parameters: input.parameters,
    }

    const [error, createdConfig] = await this.filterConfigDAO.upsert(
      ctx,
      input.userID,
      input.companyID,
      input.name,
      input.type,
      filterConfig,
    )

    if (error) return [error]
    return [undefined, createdConfig]
  }
}
