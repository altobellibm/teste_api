import {
  Context,
  emptyResult,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { ThemeGroupDAO } from '@/domain/ThemeGroup'

import { IDGenerator, InvalidInputError } from './shared'

export interface CreateThemeGroupUCInput {
  companyID: string
  name: string
  weight?: number
}

export class CreateThemeGroupUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly themeGroupDAO: ThemeGroupDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    themeGroupDAO: ThemeGroupDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.themeGroupDAO = constructor.themeGroupDAO
  }

  async execute(
    ctx: Context,
    input: CreateThemeGroupUCInput,
  ): PromisedResult<void> {
    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (fetchCompanyError) return [fetchCompanyError]

    const idFields: any[] = [input.companyID, input.name]
    if (input.weight) idFields.push(input.weight)
    const id = this.idGenerator.deterministic(...idFields)

    const [fetchError, existingThemeGroup] = await this.themeGroupDAO.fetchOne(
      ctx,
      { id },
    )
    if (fetchError) {
      if (!Errors.matchError(fetchError, ResourceNotFoundError)) {
        return [fetchError]
      }
    }
    if (existingThemeGroup) {
      return [new InvalidInputError('Grupo já cadastrado')]
    }

    const [saveError] = await this.themeGroupDAO.save(ctx, {
      id,
      companyInternalID: company.internalID,
      name: input.name,
      weight: input.weight,
      startDate: new Date(),
      endDate: undefined,
    })
    if (saveError) return [saveError]
    return emptyResult
  }
}
