import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'

import { getEntityManager } from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  PromisedResult,
} from '@/domain'

import {
  TermType,
  TermCategory,
  PromptTerm,
  PromptTermDAO,
} from '@/domain/PromptTerm'

import { parseErrorType } from '../../shared'
import { PromptTermEntity } from './PromptTerm.entity'

@Injectable()
export class PromptTermRepository implements PromptTermDAO {
  constructor(private readonly dataSource: DataSource) {}

  async saveMany(
    ctx: Context,
    terms: BaseModel<PromptTerm>[],
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptTermEntity,
    )

    const batchSize = 50
    for (let i = 0; i < terms.length; i += batchSize) {
      const batch = terms.slice(i, i + batchSize)
      const entities = batch.map((term) => repository.create(term))

      const [error] = await asyncResult(
        repository.save(entities, { chunk: batchSize }),
      )
      if (error) return [parseErrorType(error)]
    }

    return emptyResult
  }

  async fetchByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<PromptTerm[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptTermEntity,
    )

    const [error, entities] = await asyncResult(
      repository.find({
        where: { companyID },
        order: { termType: 'ASC', termCategory: 'ASC' },
      }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, entities.map((entity) => entity.model)]
  }

  async deleteByCompanyAndType(
    ctx: Context,
    companyID: string,
    termType?: TermType,
    termCategory?: TermCategory,
    dataSourceID?: number,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptTermEntity,
    )

    const where: any = { companyID }
    if (termType) where.termType = termType
    if (termCategory) where.termCategory = termCategory
    if (dataSourceID) where.dataSourceID = dataSourceID

    const [error] = await asyncResult(repository.delete(where))
    if (error) return [parseErrorType(error)]

    return emptyResult
  }
}
