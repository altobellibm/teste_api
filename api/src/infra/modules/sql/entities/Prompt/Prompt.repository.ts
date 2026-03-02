import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'

import { getEntityManager, TypeOrmFilterAdapter } from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyPagination,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'
import { Prompt, PromptDAO } from '@/domain/Prompt'

import { parseErrorType } from '../../shared'
import { filledPage } from '../BaseEntity'
import { PromptEntity } from './Prompt.entity'

@Injectable()
export class PromptRepository implements PromptDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: BaseModel<Prompt>): PromisedResult<Prompt> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptEntity,
    )

    const entity = repository.create(input)
    const [error, savedEntity] = await asyncResult(repository.save(entity))
    if (error) return [parseErrorType(error)]
    return [undefined, savedEntity.model]
  }

  async saveMany(
    ctx: Context,
    models: BaseModel<Prompt>[],
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptEntity,
    )

    const batchSize = 50
    for (let i = 0; i < models.length; i += batchSize) {
      const batch = models.slice(i, i + batchSize)
      const entities = batch.map((model) => repository.create(model))

      const [error] = await asyncResult(
        repository.save(entities, { chunk: batchSize }),
      )
      if (error) return [parseErrorType(error)]
    }

    return emptyResult
  }

  async saveDefaultPrompts(
    ctx: Context,
    companyID: string,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query('SELECT control.insert_default_prompts($1)', [
        companyID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Prompt>,
    paginator?: Paginator<Prompt>,
  ): PromisedResult<Paginated<Prompt>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [fetchError, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order || { promptType: 'ASC' },
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (fetchError) return [parseErrorType(fetchError)]
    if (!entities) return [undefined, [total, []]]
    return filledPage(total, entities)
  }

  async fetchByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<Prompt[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptEntity,
    )

    const [error, entities] = await asyncResult(
      repository.find({
        where: { companyID },
        order: { promptType: 'ASC' },
      }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, entities.map((entity) => entity.model)]
  }

  async existsByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<boolean> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptEntity,
    )

    const [error, count] = await asyncResult(
      repository.count({
        where: { companyID },
      }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, count === 8]
  }
}
