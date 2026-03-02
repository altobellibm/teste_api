import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyResult,
} from '@/domain'
import { Polarity, PolarityDAO } from '@/domain/Polarity'

import { PolarityEntity } from './Polarity.entity'

@Injectable()
export class PolarityRepository implements PolarityDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(ctx: Context, input: Partial<Polarity>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PolarityEntity,
    )

    const [updateError] = await asyncResult(
      repository.update({ id: input.id }, { weight: input.weight }),
    )

    if (updateError) return [parseErrorType(updateError)]

    return emptyResult
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Polarity>,
    paginator: Paginator<Polarity>,
  ): PromisedResult<Paginated<Polarity>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PolarityEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    let queryBuilder = repository.createQueryBuilder('p')
    if (adaptedFilter) {
      const appendedFilters = TypeOrmFilterAdapter.appendAlias(
        adaptedFilter,
        'p',
      )
      queryBuilder = queryBuilder.where(appendedFilters)
    }

    const [countError, count] = await asyncResult(queryBuilder.getCount())
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    if (paginator) {
      queryBuilder = queryBuilder.take(paginator.limit).skip(paginator.offset)
      if (paginator.order) {
        const appendedOrder = TypeOrmFilterAdapter.appendAlias(
          paginator.order,
          'p',
        )
        queryBuilder = queryBuilder.orderBy(appendedOrder)
      }
    }

    const [error, entities] = await asyncResult(queryBuilder.getMany())

    if (error) return [parseErrorType(error)]
    if (!entities?.length) return [undefined, [0, []]]
    return [
      undefined,
      [
        count,
        entities.map((entity: PolarityEntity): Polarity => entity.toModel()),
      ],
    ]
  }
}
