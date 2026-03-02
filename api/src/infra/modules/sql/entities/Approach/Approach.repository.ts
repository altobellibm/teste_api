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
  Result,
} from '@/domain'
import { Approach, ApproachDAO } from '@/domain/Approach'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import { filledPage } from '../BaseEntity'
import { ApproachEntity } from './Approach.entity'

@Injectable()
export class ApproachRepository implements ApproachDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(ctx: Context, input: Partial<Approach>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ApproachEntity,
    )

    const [updateError] = await asyncResult(
      repository.update(
        {
          name: input.name,
        },
        {
          weight: input.weight,
        },
      ),
    )

    if (updateError) return [parseErrorType(updateError)]

    return emptyResult
  }

  async find(ctx: Context, id: string): Promise<Result<Approach>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ApproachEntity,
      )
      const approach = await repository.findOneBy({ internalID: parseInt(id) })
      if (!approach) {
        return Result.empty()
      }
      return Result.from(approach.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Approach>,
  ): PromisedResult<Approach> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ApproachEntity,
    )
    const [error, approach] = await asyncResult(
      repository.findOneOrFail({ where: TypeOrmFilterAdapter.adapt(filter) }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, approach.model]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Approach>,
    paginator?: Paginator<Approach>,
  ): PromisedResult<Paginated<Approach>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ApproachEntity,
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
    if (!entities) return emptyPage(total)
    return filledPage(total, entities)
  }

  async fetchManyAsKeyValues(
    ctx: Context,
    name: string,
  ): PromisedResult<Paginated<Approach>> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    let whereCondition = 'WHERE 1=1'
    const queryParams: string[] = []

    if (name && name.trim() !== '') {
      whereCondition += ' AND LOWER(nome) LIKE LOWER($1)'
      queryParams.push(`%${name}%`)
    }

    const countQuery = `
      SELECT COUNT(*)
      FROM public.tabordagem
      ${whereCondition}
    `

    const [countError, countResult] = await asyncResult(
      entityManager.query<any[]>(countQuery, queryParams),
    )
    if (countError) return [parseErrorType(countError)]
    const total = parseInt(countResult[0].count)
    if (!total) return emptyPagination

    const [error, rows] = await asyncResult(
      entityManager.query<any[]>(
        `SELECT
          idabordagem, nome
        FROM public.tabordagem
        ${whereCondition}
        ORDER BY nome ASC
        LIMIT 10000`,
        queryParams,
      ),
    )
    if (error) return [parseErrorType(error)]
    const mappedValues = rows.map(
      (row) =>
        ({
          internalID: row.idabordagem,
          name: row.nome,
        }) as Approach,
    )
    return [undefined, [total, mappedValues]]
  }
}
