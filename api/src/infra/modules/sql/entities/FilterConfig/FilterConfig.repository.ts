import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'

import {
  asyncResult,
  Context,
  emptyPage,
  emptyPagination,
  emptyResult,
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

import {
  FilterConfig,
  FilterConfigDAO,
  FilterConfigType,
} from '@/domain/FilterConfig'
import { filledPage } from '../BaseEntity'
import { FilterConfigEntity } from './FilterConfig.entity'

@Injectable()
export class FilterConfigRepository implements FilterConfigDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    filterConfig: FilterConfig,
  ): PromisedResult<FilterConfig> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
    )

    const entity = {
      ...filterConfig,
      created: filterConfig.created || new Date(),
      updated: new Date(),
    }

    const [error] = await asyncResult(repository.save(entity))
    if (error) return [parseErrorType(error)]
    return [undefined, filterConfig]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<FilterConfig>,
    paginator?: Paginator<FilterConfig>,
  ): PromisedResult<Paginated<FilterConfig>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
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
    if (!entities?.length) return emptyPage(total)
    return filledPage(total, entities)
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<FilterConfig>,
  ): PromisedResult<FilterConfig> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, entity] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, entity.model]
  }

  async update(
    ctx: Context,
    id: string,
    updates: Partial<FilterConfig>,
  ): PromisedResult<FilterConfig> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
    )

    const updateData = {
      ...updates,
      updated: new Date(),
    }

    const [error] = await asyncResult(repository.update(id, updateData))
    if (error) return [parseErrorType(error)]

    return this.fetchOne(ctx, { id })
  }

  async delete(ctx: Context, id: string): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
    )

    const [error] = await asyncResult(repository.delete(id))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async upsert(
    ctx: Context,
    userID: string,
    companyID: string,
    name: string,
    type: FilterConfigType,
    filterConfig: FilterConfig,
  ): PromisedResult<FilterConfig> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      FilterConfigEntity,
    )

    const [findError, existingEntity] = await asyncResult(
      repository.findOne({
        where: {
          userID,
          companyID,
          name,
          type,
        },
      }),
    )

    if (findError) return [parseErrorType(findError)]

    if (existingEntity) {
      const updateData = {
        ...filterConfig,
        id: existingEntity.id,
        updated: new Date(),
      }

      const [updateError] = await asyncResult(repository.save(updateData))
      if (updateError) return [parseErrorType(updateError)]
      return [undefined, updateData]
    } else {
      const entity = {
        ...filterConfig,
        created: filterConfig.created || new Date(),
        updated: new Date(),
      }

      const [error] = await asyncResult(repository.save(entity))
      if (error) return [parseErrorType(error)]
      return [undefined, filterConfig]
    }
  }
}
