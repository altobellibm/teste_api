import { DataSource as DSTypeORM } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
} from '@/domain'
import { DataSource, DataSourceDAO } from '@/domain/DataSource'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'

import { DataSourceEntity } from './DataSource.entity'

@Injectable()
export class DataSourceRepository implements DataSourceDAO {
  constructor(private readonly ds: DSTypeORM) {}

  async fetchOne(ctx: Context, id: number): PromisedResult<DataSource> {
    const repository = getEntityManager(ctx, this.ds).getRepository(
      DataSourceEntity,
    )
    const [error, row] = await asyncResult(repository.findOneByOrFail({ id }))
    if (error) return [parseErrorType(error)]
    return [undefined, row]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<DataSource>,
    paginator?: Paginator<DataSource>,
  ): PromisedResult<Paginated<DataSource>> {
    const repository = getEntityManager(ctx, this.ds).getRepository(
      DataSourceEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    let qBuilder = repository.createQueryBuilder('ds').distinct(true)
    if (adaptedFilter) {
      const appendedFilters = TypeOrmFilterAdapter.appendAlias(
        adaptedFilter,
        'ds',
      )
      qBuilder = qBuilder.where(appendedFilters)
    }

    const [countError, count] = await asyncResult(qBuilder.getCount())
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    if (paginator) {
      qBuilder = qBuilder.take(paginator.limit).skip(paginator.offset)
      if (paginator.order) {
        const appendedOrder = TypeOrmFilterAdapter.appendAlias(
          paginator.order,
          'ds',
        )
        qBuilder = qBuilder.orderBy(appendedOrder)
      }
    }

    const [error, dataSourceEntities] = await asyncResult(qBuilder.getMany())

    if (error) return [parseErrorType(error)]
    if (!dataSourceEntities?.length) return [undefined, [0, []]]
    return [
      undefined,
      [count, dataSourceEntities.map((entity) => entity.model)],
    ]
  }
}
