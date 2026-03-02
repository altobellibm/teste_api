import { Context, Paginated, Paginator, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  FilterConfig,
  FilterConfigDAO,
  FilterConfigType,
} from '@/domain/FilterConfig'

export type ListFilterConfigsInput = {
  userID: string
  companyID: string
  type?: FilterConfigType
  paginator: Paginator<FilterConfig>
}

export class ListFilterConfigsUseCase {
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
    input: ListFilterConfigsInput,
  ): PromisedResult<Paginated<FilterConfig>> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const filter: any = {
      userID: input.userID,
      companyID: input.companyID,
    }

    if (input.type) {
      filter.type = input.type
    }

    const [error, paginatedElements] = await this.filterConfigDAO.fetchMany(
      ctx,
      filter,
      input.paginator,
    )

    if (error) return [error]
    return [undefined, paginatedElements]
  }
}
