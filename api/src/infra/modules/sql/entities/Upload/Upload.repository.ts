import {
  asyncResult,
  BaseModel,
  Context,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'
import { UpdateUploadInput, Upload, UploadDAO } from '@/domain/Upload'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import { Injectable } from '@nestjs/common'

import { DataSource, FindOneOptions, FindOptionsWhere } from 'typeorm'

import {
  emptyPage,
  emptyPagination,
  emptyResult,
  Filter,
  InvalidInputError,
  Str,
} from '@/domain/shared'
import { ApplicationError } from '@/logic/shared'
import { filledPage } from '../BaseEntity'
import { UploadEntity } from './Upload.entity'

@Injectable()
export class UploadRepository implements UploadDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, upload: BaseModel<Upload>): PromisedResult<Upload> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UploadEntity,
    )
    await repository.save(upload, { reload: false })
    const [insertError, insertedUpload] = await asyncResult(
      repository.save(upload),
    )
    if (insertError) return [parseErrorType(insertError)]
    return [undefined, insertedUpload]
  }

  async update(
    ctx: Context,
    id: string,
    input: UpdateUploadInput,
  ): PromisedResult<void> {
    if (Str.from(id).isBlank) {
      return [new ApplicationError('id is empty')]
    }
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UploadEntity,
    )

    const fieldsToUpdate: NodeJS.Dict<any> = {
      status: input.status,
      updatedAt: input.occurredAt,
    }

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(UploadEntity)
        .set(fieldsToUpdate)
        .where('id = :id', { id })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(ctx: Context, id: string): PromisedResult<Upload> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UploadEntity,
    )

    const options: FindOneOptions<UploadEntity> = {
      where: { id },
      relations: ['logs'],
      loadEagerRelations: true,
    }

    const [error, upload] = await asyncResult(repository.findOneOrFail(options))

    if (error) return [parseErrorType(error)]

    return [
      undefined,
      {
        ...upload.model,
        logs: upload.logs?.map((log) => log.model),
      },
    ]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Upload>,
    paginator?: Paginator<Upload>,
  ): PromisedResult<Paginated<Upload>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UploadEntity,
    )

    const adaptedFilters = TypeOrmFilterAdapter.adapt(filter)
    if (!adaptedFilters) {
      return [new InvalidInputError('filter cannot be empty')]
    }

    const entityFilters = adaptedFilters as FindOptionsWhere<UploadEntity>

    const [countError, total] = await asyncResult(
      repository.count({ where: entityFilters }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [error, entities] = await asyncResult(
      repository.find({
        where: entityFilters,
        order: paginator?.order || { createdAt: 'DESC' },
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
      UploadEntity,
    )

    const queryBuilder = repository.createQueryBuilder()

    const [error] = await asyncResult(
      queryBuilder
        .delete()
        .from(UploadEntity)
        .where('id IN (:...uploadIds)', { uploadIds })
        .andWhere('company_id = :companyId', { companyId })
        .execute(),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }
}
