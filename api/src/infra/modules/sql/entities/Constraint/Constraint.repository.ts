import { DataSource, IsNull } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
} from '@/infra/modules/sql'

import {
  BaseModel,
  Context,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
  asyncResult,
  emptyResult,
} from '@/domain'
import {
  Constraint,
  ConstraintDAO,
  ConstraintFilter,
} from '@/domain/Constraint'

import { ConstraintEntity } from './Constraint.entity'

@Injectable()
export class ConstraintRepository implements ConstraintDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: BaseModel<Constraint>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query(
        'SELECT public.inserirportavoz($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [
          input.companyInternalID,
          input.predicate,
          input.operation,
          input.startDate,
          input.endDate,
          input.operationValue,
          input.pj,
          input.scoreCena,
          input.id,
          null,
          input.variations,
        ],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async find(ctx: Context, id: string): Promise<Result<Constraint>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ConstraintEntity,
      )
      const constraint = await repository.findOneBy({ id })
      if (!constraint) {
        return Result.empty()
      }
      return Result.from(constraint.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: ConstraintFilter,
    paginator?: Paginator<Constraint>,
  ): PromisedResult<Paginated<Constraint>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ConstraintEntity,
    )

    const entityFilter: Record<string, any> = {
      ...(filter.companyInternalID && {
        companyInternalID: filter.companyInternalID,
      }),
      ...(filter.predicate && { predicate: filter.predicate }),
      ...(filter.operation && { operation: filter.operation }),
      ...(filter.pj !== undefined && { pj: filter.pj }),
      ...(filter.scoreCena !== undefined && { scoreCena: filter.scoreCena }),
      ...(filter.variations !== undefined && {
        variations: filter.variations || undefined,
      }),
      ...(filter.endDate === null && { endDate: IsNull() }),
    }

    const [countError, count] = await asyncResult(
      repository.countBy(entityFilter),
    )
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]
    const [error, constraints] = await asyncResult(
      repository.find({
        where: entityFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [error]
    return [
      undefined,
      [count, constraints.map((constraint) => constraint.model)],
    ]
  }

  async fetchOne(ctx: Context, id: string): PromisedResult<Constraint> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ConstraintEntity,
    )

    const [error, row] = await asyncResult(
      repository.findOneOrFail({ where: { id: id } }),
    )

    if (error) return [parseErrorType(error)]

    return [undefined, row.model]
  }

  async update(
    ctx: Context,
    input: BaseModel<Constraint>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ConstraintEntity,
    )

    const queryBuilder = repository.createQueryBuilder()

    const updateData: any = {
      predicate: input.predicate,
      pj: input.pj,
      scoreCena: input.scoreCena,
    }

    if ('variations' in input) {
      updateData.variations = input.variations
    }

    const [error] = await asyncResult(
      queryBuilder
        .update(ConstraintEntity)
        .set(updateData)
        .where('id = :id', { id: input.id })
        .execute(),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async delete(ctx: Context, id: string): Promise<Result<void>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ConstraintEntity,
      )
      await repository.update({ id }, { endDate: new Date() as any })
      return Result.empty()
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async toggle(
    ctx: Context,
    id: string,
    companyInternalID: number,
    isActive: boolean,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ConstraintEntity,
    )

    const [error] = await asyncResult(
      repository.update(
        { id, companyInternalID },
        { endDate: isActive ? null : (new Date() as any) },
      ),
    )

    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
