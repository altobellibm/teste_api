import { Context, PromisedResult, ResourceNotFoundError } from '@/domain'
import {
  CompanyClipperDAO,
  UpdateCompanyClipperInput,
} from '@/domain/CompanyClipper'
import { Logger } from '@/domain/shared/Logger'
import { InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { Errors } from '@shared/errors'

export type UseCaseInput = {
  companyID: string
  companyClipperID: string
  acronym?: string
  apiKey?: string
  url?: string
  monitorAssociatedThemes?: boolean
}

export class UpdateCompanyClipperUseCase {
  private readonly companyClipperDAO: CompanyClipperDAO
  private readonly logger: Logger

  constructor(constructor: {
    companyClipperDAO: CompanyClipperDAO
    logger: Logger
  }) {
    this.companyClipperDAO = constructor.companyClipperDAO
    this.logger = constructor.logger
  }

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<void> {
    const { companyID, companyClipperID } = input
    const [fetchCompanyClipperError] = await this.companyClipperDAO.fetchOne(
      ctx,
      {
        companyID,
        id: companyClipperID,
      },
    )
    if (fetchCompanyClipperError) {
      this.logger.error(
        ctx,
        `failed to fetch company clipper [company: '${companyID}, clipper: ${companyClipperID}]'`,
        fetchCompanyClipperError,
      )
      if (Errors.matchError(fetchCompanyClipperError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const updateInput: UpdateCompanyClipperInput = {
      companyID,
      companyClipperID: companyClipperID,
    }

    if (input.acronym) {
      updateInput.acronym = input.acronym
    }
    if (input.apiKey) {
      updateInput.apiKey = input.apiKey
    }
    if (input.url) {
      updateInput.url = input.url
    }
    if (input.monitorAssociatedThemes !== undefined) {
      updateInput.brandMonitoringOnly = input.monitorAssociatedThemes
    }

    const [updateError] = await this.companyClipperDAO.update(ctx, updateInput)
    if (updateError) throw new InternalServerErrorException()
    return [undefined, undefined]
  }
}
