import { BaseModel, Context, emptyResult, PromisedResult } from '@/domain'
import { BlobDAO } from '@/domain/BlobContent'
import { CompanyDAO } from '@/domain/Company'
import {
  Constraint,
  ConstraintDAO,
  ConstraintOperation,
} from '@/domain/Constraint'

import { IDGenerator } from './shared'

export interface CreateSpokespersonInput {
  companyID: string
  name: string
  pj: boolean
  scoreCena: boolean
  variations?: string[]
}

export class CreateSpokespersonsUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly constraintDAO: ConstraintDAO
  private readonly blobDAO: BlobDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    constraintDAO: ConstraintDAO
    blobDAO: BlobDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.constraintDAO = constructor.constraintDAO
    this.blobDAO = constructor.blobDAO
  }

  async execute(
    ctx: Context,
    input: CreateSpokespersonInput,
  ): PromisedResult<void> {
    const [fetchCompanyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (fetchCompanyError) return [fetchCompanyError]

    const operation: ConstraintOperation = ConstraintOperation.Keep
    const startDate = new Date()
    const id = this.idGenerator.deterministic(
      input.companyID,
      input.name,
      operation,
      input.pj,
    )

    const variationsString = input.variations?.join(';') || null

    const constraint: BaseModel<Constraint> = {
      id,
      companyInternalID: company.internalID,
      predicate: input.name,
      startDate,
      pj: input.pj,
      operation,
      scoreCena: input.scoreCena,
      variations: variationsString,
    }

    const [saveError] = await this.constraintDAO.save(ctx, constraint)
    if (saveError) return [saveError]
    return emptyResult
  }
}
