import { DataSource, FindOptionsWhere } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  BaseModel,
  Context,
  Filter,
  InvalidInputError,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyPage,
  emptyPagination,
  emptyResult,
} from '@/domain'
import {
  CompanyClipper,
  CompanyClipperDAO,
  UpdateCompanyClipperInput,
} from '@/domain/CompanyClipper'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { CompanyClipperEntity } from './CompanyClipper.entity'
import { filledPage } from '../BaseEntity'

@Injectable()
export class CompanyClipperRepository implements CompanyClipperDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    input: BaseModel<CompanyClipper>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyClipperEntity,
    )
    const [saveError] = await asyncResult(repository.save(input))
    if (saveError) return [parseErrorType(saveError)]
    return emptyResult
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<CompanyClipper>,
  ): PromisedResult<CompanyClipper> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyClipperEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, result] = await asyncResult(
      repository.findOneOrFail({
        where: adaptedFilter,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, result]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<CompanyClipper>,
    paginator?: Paginator<CompanyClipper>,
  ): PromisedResult<Paginated<CompanyClipper>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyClipperEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const [error, elements] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]
    if (!elements.length) return emptyPage(total)
    return filledPage(total, elements)
  }

  async update(
    ctx: Context,
    input: UpdateCompanyClipperInput,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyClipperEntity,
    )

    const queryInput: NodeJS.Dict<string | boolean> = {}

    if (input.acronym) queryInput.acronym = input.acronym
    if (input.apiKey) queryInput.apiKey = input.apiKey
    if (input.url) queryInput.url = input.url
    if (input.brandMonitoringOnly != undefined)
      queryInput.brandMonitoringOnly = input.brandMonitoringOnly

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(CompanyClipperEntity)
        .set(queryInput)
        .where('companyID = :companyID', { companyID: input.companyID })
        .andWhere('id = :id', { id: input.companyClipperID })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async delete(
    ctx: Context,
    filter: Filter<CompanyClipper>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyClipperEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    if (!adaptedFilter) return [new InvalidInputError('filter cannot be empty')]

    const [error] = await asyncResult(
      repository.delete(
        adaptedFilter as FindOptionsWhere<CompanyClipperEntity>,
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
