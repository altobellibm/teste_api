import {
  BaseModel,
  Context,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { KeyMessage, KeyMessageDAO } from '@/domain/KeyMessage'

import { DataSourceDAO } from '@/domain/DataSource'
import { InvalidInputError } from '../shared'

export type CreateKeyMessageInput = {
  companyID: string
  message: string
  premises: string
  exclusionPremisses?: string
  dataSourceID?: number
}

export class CreateKeyMessageUseCase {
  private readonly companyDAO: CompanyDAO
  private readonly keyMessageDAO: KeyMessageDAO
  private readonly dataSourceDAO: DataSourceDAO

  constructor(constructor: {
    companyDAO: CompanyDAO
    keyMessageDAO: KeyMessageDAO
    dataSourceDAO: DataSourceDAO
  }) {
    this.companyDAO = constructor.companyDAO
    this.keyMessageDAO = constructor.keyMessageDAO
    this.dataSourceDAO = constructor.dataSourceDAO
  }

  async execute(
    ctx: Context,
    input: CreateKeyMessageInput,
  ): PromisedResult<BaseModel<KeyMessage>> {
    const [findCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })

    if (findCompanyError) {
      return [findCompanyError]
    }

    const dataSourceIDs = input.dataSourceID ? [input.dataSourceID] : [1, 2]

    for (const dataSourceID of dataSourceIDs) {
      const [findDataSourceError, dataSource] =
        await this.dataSourceDAO.fetchOne(ctx, dataSourceID)

      if (findDataSourceError || !dataSource) {
        return [new InvalidInputError('Fonte de dados inválida')]
      }

      const [findKeyMessageError, existingKeyMessage] =
        await this.keyMessageDAO.fetchOne(ctx, {
          companyInternalID: company.internalID,
          message: input.message,
          dataSourceID: dataSourceID,
        })

      if (findKeyMessageError) {
        if (!Errors.matchError(findKeyMessageError, ResourceNotFoundError)) {
          return [findKeyMessageError]
        }
      }
      if (existingKeyMessage)
        return [
          new InvalidInputError(
            `Mensagem-chave já cadastrada para esta fonte de dados`,
          ),
        ]

      const keyMessageBaseModel: Partial<BaseModel<KeyMessage>> = {
        companyInternalID: company.internalID,
        message: input.message,
        rules: input.premises,
        exclusionRules: input.exclusionPremisses,
        dataSource: dataSource,
        dataSourceID: dataSource.id,
        startDate: new Date(),
        endDate: null,
        isActive: true,
      }

      const [error] = await this.keyMessageDAO.save(
        ctx,
        keyMessageBaseModel as BaseModel<KeyMessage>,
      )
      if (error) return [error]
    }

    return [undefined, {} as BaseModel<KeyMessage>]
  }
}
