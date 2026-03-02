import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  asyncResult,
  Context,
  emptyPage,
  emptyPagination,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import { Mention, MentionDAO } from '@/domain/Mentions'
import { OrderAdapter } from '@/domain/shared/OrderAdapter'
import { filledPage } from '../BaseEntity'
import { MentionViewEntity } from './Mention.entity'

@Injectable()
export class MentionRepository implements MentionDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetchMany(
    ctx: Context,
    filter: Filter<Mention>,
    paginator?: Paginator<Mention>,
  ): PromisedResult<Paginated<Mention>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      MentionViewEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const adaptedOrder = OrderAdapter.adaptOrder(paginator?.order, {})

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: adaptedOrder,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!entities?.length) return emptyPage(total)
    return filledPage(total, entities)
  }
}
