import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { DataSourceDAO } from '@/domain/DataSource'
import { KeyMessage, KeyMessageDAO } from '@/domain/KeyMessage'

export type UpdateKeyMessageInput = {
  companyID: string
  message: string
  dataSourceID: number
  premises?: string
  exclusionPremisses?: string
}

export class UpdateKeyMessageUseCase {
  private readonly keyMessageDAO: KeyMessageDAO
  private readonly companyDAO: CompanyDAO
  private readonly dataSourceDAO: DataSourceDAO

  constructor(constructor: {
    keyMessageDAO: KeyMessageDAO
    companyDAO: CompanyDAO
    dataSourceDAO: DataSourceDAO
  }) {
    this.keyMessageDAO = constructor.keyMessageDAO
    this.companyDAO = constructor.companyDAO
    this.dataSourceDAO = constructor.dataSourceDAO
  }

  async execute(
    ctx: Context,
    input: UpdateKeyMessageInput,
  ): PromisedResult<KeyMessage> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]
    if (!company) return [new ResourceNotFoundError('Empresa não encontrada')]

    const [dataSourceError, dataSource] = await this.dataSourceDAO.fetchOne(
      ctx,
      input.dataSourceID,
    )
    if (dataSourceError || !dataSource) {
      return [new ResourceNotFoundError('Fonte de dados não encontrada')]
    }

    const [keyMessageError, keyMessage] = await this.keyMessageDAO.fetchOne(
      ctx,
      {
        companyInternalID: company.internalID,
        message: input.message,
        dataSourceID: input.dataSourceID,
      },
    )
    if (keyMessageError) return [keyMessageError]
    if (!keyMessage)
      return [new ResourceNotFoundError('Mensagem-chave não encontrada')]

    const updateInput: Partial<KeyMessage> = {
      companyInternalID: company.internalID,
      message: input.message,
      dataSourceID: dataSource.id,
    }

    if (typeof input.premises !== 'undefined') {
      updateInput.rules = input.premises
    }
    if (typeof input.exclusionPremisses !== 'undefined') {
      updateInput.exclusionRules = input.exclusionPremisses
    }

    const [updateError, updatedKeyMessage] = await this.keyMessageDAO.update(
      ctx,
      updateInput,
    )
    if (updateError) return [updateError]

    return [undefined, updatedKeyMessage]
  }
}
