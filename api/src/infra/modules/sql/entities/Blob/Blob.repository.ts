import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  TypeOrmFilterAdapter,
  getEntityManager,
  parseErrorType,
} from '@/infra/modules/sql'

import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyResult,
} from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'

import { BlobEntity } from './Blob.entity'

@Injectable()
export class BlobRepository implements BlobDAO {
  constructor(private readonly dataSource: DataSource) {}
  async fetchMany(
    ctx: Context,
    filter: Filter<Blob>,
    paginator: Paginator<Blob>,
  ): PromisedResult<Paginated<Blob>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BlobEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, blobs] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!blobs) return [undefined, [0, []]]

    return [undefined, [count, blobs.map((item) => item.model)]]
  }

  async save(ctx: Context, blob: BaseModel<Blob>): PromisedResult<Blob> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BlobEntity,
    )
    const [error, row] = await asyncResult(repository.save(blob))
    if (error) return [parseErrorType(error)]
    return [undefined, row.model]
  }

  async fetchOne(ctx: Context, filter: Filter<Blob>): PromisedResult<Blob> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BlobEntity,
    )
    const [fetchError, entity] = await asyncResult(
      repository.findOneOrFail({
        where: TypeOrmFilterAdapter.adapt(filter),
      }),
    )
    if (fetchError) return [parseErrorType(fetchError)]
    return [undefined, entity.model]
  }

  async delete(ctx: Context, id: string): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BlobEntity,
    )
    const [deleteError] = await asyncResult(repository.delete({ id }))
    if (deleteError) return [parseErrorType(deleteError)]
    return emptyResult
  }
}
