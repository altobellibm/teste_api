import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { KeyMessageDAO } from '@/domain/KeyMessage'

export type ToggleKeyMessageActiveInput = {
  companyID: string
  message: string
  dataSourceID: number
  isActive: boolean
}

export class ToggleKeyMessageActiveUseCase {
  private readonly keyMessageDAO: KeyMessageDAO
  private readonly companyDAO: CompanyDAO

  constructor(constructor: {
    keyMessageDAO: KeyMessageDAO
    companyDAO: CompanyDAO
  }) {
    this.keyMessageDAO = constructor.keyMessageDAO
    this.companyDAO = constructor.companyDAO
  }

  async execute(
    ctx: Context,
    input: ToggleKeyMessageActiveInput,
  ): PromisedResult<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]
    if (!company) return [new ResourceNotFoundError('Empresa não encontrada')]

    const [toggleError] = await this.keyMessageDAO.toggleActive(
      ctx,
      company.internalID,
      input.message,
      input.dataSourceID,
      input.isActive,
    )
    if (toggleError) return [toggleError]

    return [undefined, undefined]
  }
}
