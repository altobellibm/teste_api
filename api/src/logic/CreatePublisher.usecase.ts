import {
  Context,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
  emptyResult,
} from '@/domain'

import { PublisherDAO } from '@/domain/Publisher'
import { ApplicationError, IDGenerator } from './shared'

type UseCaseInput = {
  companyInternalID: number
  name: string
  weight: number
  minFollowers?: number
  maxFollowers?: number
}

export class CreatePublisherUseCase {
  constructor(
    private readonly idGenerator: IDGenerator,
    private readonly publisherDAO: PublisherDAO,
  ) {}

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<void> {
    const id = this.idGenerator.deterministic(
      input.companyInternalID,
      input.companyInternalID,
      input.name,
      input.weight,
      input.minFollowers,
      input.maxFollowers,
    )
    const [findError, publisher] = await this.publisherDAO.fetchOne(ctx, { id })
    if (findError) {
      if (!Errors.matchError(findError, ResourceNotFoundError)) {
        return [findError]
      }
    }
    if (publisher) return [new ApplicationError('Publicador já cadastrado')]
    const [error] = await this.publisherDAO.save(ctx, {
      id,
      companyInternalID: input.companyInternalID,
      type: input.name,
      weight: input.weight,
      minFollowers: input.minFollowers,
      maxFollowers: input.maxFollowers,
      startDate: new Date(),
    })
    if (error) return [error]
    return emptyResult
  }
}
