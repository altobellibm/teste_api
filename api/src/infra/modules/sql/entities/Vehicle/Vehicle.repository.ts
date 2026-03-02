import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyPagination,
  filledPage,
} from '@/domain'
import { Vehicle, VehicleDAO } from '@/domain/Vehicle'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'

import { VehicleEntity } from './Vehicle.entity'

@Injectable()
export class VehicleRepository implements VehicleDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetchMany(
    ctx: Context,
    filter: Filter<Vehicle>,
    paginator?: Paginator<Vehicle>,
  ): PromisedResult<Paginated<Vehicle>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      VehicleEntity,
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
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (fetchError) return [parseErrorType(fetchError)]
    if (!entities) return emptyPagination
    return filledPage(
      total,
      entities.map((entity) => entity.toModel()),
    )
  }
}
