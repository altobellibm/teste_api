import {
  Context,
  emptyResult,
  InvalidInputError,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { CompanyUsersDAO } from '@/domain/CompanyUsers'
import { IDGenerator } from './shared'

export type CreateCompanyUsersInput = {
  userID: string
  companyIDs: string[]
}

export class CreateCompanyUsersUseCase {
  constructor(
    private readonly companyUsersDAO: CompanyUsersDAO,
    private readonly companyDAO: CompanyDAO,
    private readonly idGeneratorDAO: IDGenerator,
  ) {}

  async execute(
    ctx: Context,
    input: CreateCompanyUsersInput,
  ): PromisedResult<void> {
    const { userID, companyIDs } = input
    const now = new Date()

    if (!companyIDs.length) {
      return [new InvalidInputError('Nenhuma companyID fornecida')]
    }

    const uniqueCompanyIDs = [...new Set(companyIDs)]
    const [fetchCompaniesErr, companiesPaginated] =
      await this.companyDAO.fetchMany(ctx, {
        id: { In: uniqueCompanyIDs },
      })

    if (fetchCompaniesErr) return [fetchCompaniesErr]

    const [, companies] = companiesPaginated
    const fetchedCompanyIDs = companies.map((c) => c.id)
    const missingIDs = uniqueCompanyIDs.filter(
      (id) => !fetchedCompanyIDs.includes(id),
    )

    if (missingIDs.length > 0) {
      return [
        new ResourceNotFoundError(
          `Empresas não encontradas: ${missingIDs.join(', ')}`,
        ),
      ]
    }

    const [findExistingError, companyUsersPaginated] =
      await this.companyUsersDAO.fetchMany(ctx, {
        userID,
        companyID: { In: fetchedCompanyIDs },
      })

    if (findExistingError) return [findExistingError]

    const [, companyUsers] = companyUsersPaginated
    const existingCompanyIDs = new Set(companyUsers.map((c) => c.companyID))
    const companyIDsToRelate = fetchedCompanyIDs.filter(
      (companyID) => !existingCompanyIDs.has(companyID),
    )

    if (!companyIDsToRelate.length) return emptyResult

    for (const companyID of companyIDsToRelate) {
      const id = this.idGeneratorDAO.deterministic([userID, companyID, now])
      const [error] = await this.companyUsersDAO.save(ctx, {
        id,
        userID,
        companyID,
        createdAt: now,
      })
      if (error) return [error]
    }

    return emptyResult
  }
}
