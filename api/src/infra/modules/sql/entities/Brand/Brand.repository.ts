import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
} from '@/domain'
import { Brand, BrandDAO } from '@/domain/Brand'

import { BrandEntity } from './Brand.entity'

@Injectable()
export class BrandRepository implements BrandDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, brand: BaseModel<Brand>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query(`SELECT public.inserirmarca($1, $2, $3, $4, $5)`, [
        brand.companyInternalID,
        brand.name,
        brand.id,
        brand.systemLogoID,
        brand.reportLogoID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(ctx: Context, filter: Filter<Brand>): PromisedResult<Brand> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BrandEntity,
    )
    const [error, brand] = await asyncResult(
      repository.findOneOrFail({ where: TypeOrmFilterAdapter.adapt(filter) }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, brand.model]
  }

  async find(ctx: Context, id: string): Promise<Result<Brand>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        BrandEntity,
      )
      const brand = await repository.findOneBy({ id })
      if (!brand) {
        return Result.empty()
      }
      return Result.from(brand.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Brand>,
    paginator?: Paginator<Brand>,
  ): PromisedResult<Paginated<Brand>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BrandEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, brands] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, [total, brands.map((brand) => brand.model)]]
  }

  async delete(ctx: Context, id: string): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BrandEntity,
    )
    const [error] = await asyncResult(repository.delete({ id }))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async update(ctx: Context, input: Partial<Brand>): PromisedResult<Brand> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      BrandEntity,
    )

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(BrandEntity)
        .set(input)
        .where('id = :id', { id: input.id })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    const [errorFetch, brand] = await asyncResult(
      repository.findOneOrFail({ where: { id: input.id } }),
    )
    if (errorFetch) return [parseErrorType(errorFetch)]
    return [undefined, brand.model]
  }
}
