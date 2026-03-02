import { Context, Paginated, Paginator, PromisedResult } from '@/domain'
import { Log, LogDAO } from '@/domain/Log'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'

import { asyncResult, emptyResult } from '@/domain'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  emptyPage,
  emptyPagination,
  Filter,
  InvalidInputError,
} from '@/domain/shared'
import { filledPage } from '../BaseEntity'
import { LogEntity } from './Log.entity'

@Injectable()
export class LogRepository implements LogDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetchOne(
    ctx: Context,
    uploadId: string,
    companyId: string,
    idPost: string,
  ): PromisedResult<Log> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      LogEntity,
    )
    const [error, upload] = await asyncResult(
      repository.findOneByOrFail({
        uploadid: uploadId,
        company_id: companyId,
        idpost: idPost,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, upload.model]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Log>,
    paginator?: Paginator<Log>,
  ): PromisedResult<Paginated<Log>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      LogEntity,
    )

    const adaptedFilters = TypeOrmFilterAdapter.adapt(filter)
    if (!adaptedFilters) {
      return [new InvalidInputError('filter cannot be empty')]
    }

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilters }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilters,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]
    if (!entities.length) return emptyPage(total)

    return filledPage(total, entities)
  }

  async deleteMany(
    ctx: Context,
    companyId: string,
    uploadIds: string[],
  ): PromisedResult<void> {
    if (uploadIds.length === 0) {
      return emptyResult
    }

    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      LogEntity,
    )

    const queryBuilder = repository.createQueryBuilder()

    const [error] = await asyncResult(
      queryBuilder
        .delete()
        .from(LogEntity)
        .where('uploadId IN (:...uploadIds)', { uploadIds })
        .andWhere('company_id = :companyId', { companyId })
        .execute(),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }
}
