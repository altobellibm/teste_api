import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'
import { PromptRule, PromptRuleDAO } from '@/domain/PromptRule'

import { PromptRuleEntity } from './PromptRule.entity'

@Injectable()
export class PromptRuleRepository implements PromptRuleDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    rule: BaseModel<PromptRule>,
  ): PromisedResult<PromptRule> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptRuleEntity,
    )
    const [error, savedRule] = await asyncResult(
      repository.save(rule, { reload: true }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, savedRule.model]
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<PromptRule>,
  ): PromisedResult<PromptRule> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptRuleEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [error, entity] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, entity.model]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<PromptRule>,
    paginator?: Paginator<PromptRule>,
  ): PromisedResult<Paginated<PromptRule>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptRuleEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, [count, entities.map((entity) => entity.model)]]
  }

  async delete(ctx: Context, filter: Filter<PromptRule>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptRuleEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    if (!adaptedFilter) {
      return [new Error('Invalid filter for delete operation')]
    }

    const [error] = await asyncResult(repository.delete(adaptedFilter))
    if (error) return [parseErrorType(error)]

    return emptyResult
  }
}
