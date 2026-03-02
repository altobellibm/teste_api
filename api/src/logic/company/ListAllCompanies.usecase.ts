import { Context, Filter, Paginated, Paginator, PromisedResult } from '@/domain'
import { Company, CompanyDAO } from '@/domain/Company'
import { Str } from '@/domain/shared'
import { UserRole } from '@/domain/User'

export type ListCompaniesFilter = {
  paginator: Paginator<Company>
  name?: string
  motherID?: string
}

export class ListAllCompaniesUseCase {
  private readonly companyDAO: CompanyDAO
  constructor(constructor: { companyDAO: CompanyDAO }) {
    this.companyDAO = constructor.companyDAO
  }

  async execute(
    ctx: Context,
    input: ListCompaniesFilter,
  ): PromisedResult<Paginated<Company>> {
    const session = ctx.session
    const filter: Filter<Company> = {}
    const companiesIDs =
      session.user.role !== UserRole.Admin ?
        (session.user.companyIDs ?? [])
      : undefined

    if (companiesIDs !== undefined) {
      filter.id = {
        In: companiesIDs,
      }
    }

    let motherInternalID: number | undefined
    if (!Str.from(input.motherID).isBlank) {
      const [findMotherError, mother] = await this.companyDAO.fetchOne(ctx, {
        id: input.motherID!,
      })
      if (findMotherError) return [findMotherError]
      motherInternalID = mother.internalID
    } else {
      filter.internalID = {
        Mod: [100, 0],
      }
    }
    if (input.name) {
      filter.name = {
        Like: `%${input.name}%`,
      }
    }

    const [error, paginatedCompanies] = await this.companyDAO.fetchMany(
      ctx,
      filter,
      input.paginator,
      motherInternalID,
    )
    if (error) return [error]
    return [undefined, paginatedCompanies]
  }
}
