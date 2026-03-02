import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyResult,
} from '@/domain'
import { Role, RoleDAO } from '@/domain/Role'
import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { RoleEntity } from './Role.entity'

@Injectable()
export class RoleRepository implements RoleDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(ctx: Context, input: Partial<Role>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      RoleEntity,
    )

    const [updateError] = await asyncResult(
      repository.update({ id: input.id }, { weight: input.weight }),
    )

    if (updateError) return [parseErrorType(updateError)]

    return emptyResult
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Role>,
    paginator: Paginator<Role>,
  ): PromisedResult<Paginated<Role>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      RoleEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const countQueryBuilder = repository.createQueryBuilder('role')
    if (adaptedFilter) {
      countQueryBuilder.where(adaptedFilter)
    }

    const [countError, countResult] = await asyncResult(
      countQueryBuilder
        .select('COUNT(DISTINCT role.name)', 'count')
        .getRawOne(),
    )

    if (countError) return [parseErrorType(countError)]
    const total = parseInt(countResult?.count || '0')
    if (!total) return [undefined, [0, []]]

    const queryBuilder = repository.createQueryBuilder('role')
    if (adaptedFilter) {
      queryBuilder.where(adaptedFilter)
    }

    queryBuilder.distinctOn(['role.name']).orderBy('role.name', 'ASC')

    if (paginator?.order) {
      Object.entries(paginator.order).forEach(([key, direction]) => {
        if (key !== 'name') {
          queryBuilder.addOrderBy(`role.${key}`, direction)
        }
      })
    }

    queryBuilder.addOrderBy('role.id', 'ASC')

    if (paginator?.limit) {
      queryBuilder.take(paginator.limit)
    }
    if (paginator?.offset) {
      queryBuilder.skip(paginator.offset)
    }

    const [error, roles] = await asyncResult(queryBuilder.getMany())

    if (error) return [parseErrorType(error)]
    return [undefined, [total, roles.map((role) => role.toModel())]]
  }
}
