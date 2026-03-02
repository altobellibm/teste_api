import { InternalServerErrorException } from '@nestjs/common'

import {
  Context,
  Errors,
  LambdaProvider,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { CompanyMakerDAO, MakerStatus } from '@/domain/CompanyMaker'
import { Env } from '@/envs'

export type CreateMakerInput = {
  companyID: string
  periodicity: string[]
  dataSourceID: number[]
  tierType: string
  gender: string
}

export class CreateMakerUseCase {
  private readonly companyMakerDAO: CompanyMakerDAO
  private readonly companyDAO: CompanyDAO
  private readonly lambdaProvider: LambdaProvider

  constructor(constructor: {
    companyMakerDAO: CompanyMakerDAO
    companyDAO: CompanyDAO
    lambdaProvider: LambdaProvider
  }) {
    this.companyMakerDAO = constructor.companyMakerDAO
    this.companyDAO = constructor.companyDAO
    this.lambdaProvider = constructor.lambdaProvider
  }

  async execute(
    ctx: Context,
    input: CreateMakerInput,
  ): PromisedResult<MakerStatus> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [error, companyMaker] = await this.companyMakerDAO.fetchOne(
      ctx,
      input.companyID,
    )
    if (error) {
      if (!Errors.matchError(error, ResourceNotFoundError)) {
        return [error]
      }
    }
    if (companyMaker) {
      const [deleteError] = await this.companyMakerDAO.delete(
        ctx,
        input.companyID,
      )
      if (deleteError) return [deleteError]
    }

    const payload = JSON.stringify({
      companyID: company.internalID,
      periodicity: input.periodicity,
      dataSourceID: input.dataSourceID,
      tierType: input.tierType,
      gender: input.gender,
    })
    const [invokeLambdaError, lambdaResult] = await this.lambdaProvider.invoke(
      ctx,
      {
        functionName: process.env[Env.LAMBDA_MAKER_NAME] ?? '',
        payload: Buffer.from(payload),
      },
    )

    if (invokeLambdaError) return [invokeLambdaError]
    if (!lambdaResult)
      return [
        new InternalServerErrorException('Maker não retornou nenhum valor'),
      ]

    const response = JSON.parse(lambdaResult.toString())

    if (response.statusCode === 200) {
      const [creationError] = await this.companyMakerDAO.create(ctx, {
        companyID: input.companyID,
        companyInternalID: company.internalID,
        collectionID: response.collectionID,
        hasDailyMonitoring: input.periodicity.includes('daily'),
        hasMonthlyMonitoring: input.periodicity.includes('monthly'),
        tier: input.tierType,
        hasPressSource: input.dataSourceID.includes(2),
        hasNetworkSource: input.dataSourceID.includes(1),
        requestAt: this.getCurrentTimestamp(),
      })
      if (creationError) return [creationError]
      return [undefined, MakerStatus.OK]
    }
    if (response.statusCode !== 200) {
      const [creationError] = await this.companyMakerDAO.create(ctx, {
        companyID: input.companyID,
        companyInternalID: company.internalID,
        hasDailyMonitoring: input.periodicity.includes('daily'),
        hasMonthlyMonitoring: input.periodicity.includes('monthly'),
        tier: input.tierType,
        hasPressSource: input.dataSourceID.includes(2),
        hasNetworkSource: input.dataSourceID.includes(1),
        requestAt: this.getCurrentTimestamp(),
      })
      if (creationError) return [creationError]
      return [undefined, MakerStatus.ERROR]
    }
    return [
      new InternalServerErrorException('Maker retornou um status inválido'),
    ]
  }

  private getCurrentTimestamp(): string {
    const now = new Date()

    const year = now.getUTCFullYear()
    const month = String(now.getUTCMonth() + 1).padStart(2, '0')
    const day = String(now.getUTCDate()).padStart(2, '0')

    const hours = String(now.getUTCHours()).padStart(2, '0')
    const minutes = String(now.getUTCMinutes()).padStart(2, '0')
    const seconds = String(now.getUTCSeconds()).padStart(2, '0')

    const milliseconds =
      String(now.getUTCMilliseconds()).padStart(3, '0') + '000'

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`
  }
}
