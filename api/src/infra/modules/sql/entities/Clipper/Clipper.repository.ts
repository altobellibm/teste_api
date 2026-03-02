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
  emptyPage,
  emptyPagination,
} from '@/domain'

import { Clipper, ClipperDAO } from '@/domain/Clipper'
import { filledPage } from '../BaseEntity'
import { ClipperEntity } from './Clipper.entity'

@Injectable()
export class ClipperRepository implements ClipperDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetchMany(
    ctx: Context,
    filter: Filter<Clipper>,
    paginator?: Paginator<Clipper>,
  ): PromisedResult<Paginated<Clipper>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClipperEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]
    if (!entities.length) return emptyPage(total)
    return filledPage(total, entities)
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Clipper>,
  ): PromisedResult<Clipper> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClipperEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, row] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, row.model]
  }
}
