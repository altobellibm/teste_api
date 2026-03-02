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
  Res,
  Result,
} from '@/domain'
import { ThemeGroup, ThemeGroupDAO } from '@/domain/ThemeGroup'

import { ThemeGroupEntity } from './ThemeGroup.entity'

@Injectable()
export class ThemeGroupRepository implements ThemeGroupDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: BaseModel<ThemeGroup>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query(
        'SELECT public.inserirgrupotema($1, $2, $3, $4, $5)',
        [
          input.name,
          input.companyInternalID,
          input.id,
          input.weight,
          input.startDate,
        ],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<ThemeGroup>,
  ): PromisedResult<ThemeGroup> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeGroupEntity,
    )
    const [error, themeGroup] = await asyncResult(
      repository.findOneOrFail({ where: TypeOrmFilterAdapter.adapt(filter) }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, themeGroup.model]
  }

  async find(ctx: Context, id: string): Promise<Result<ThemeGroup>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ThemeGroupEntity,
      )
      const themeGroup = await repository.findOneBy({ id })
      if (!themeGroup) {
        return Result.empty()
      }
      return Result.from(themeGroup.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<ThemeGroup>,
    paginator?: Paginator<ThemeGroup>,
  ): PromisedResult<Paginated<ThemeGroup>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeGroupEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, themeGroups] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [
      undefined,
      [total, themeGroups.map((themeGroup) => themeGroup.model)],
    ]
  }

  async search(
    ctx: Context,
    companyInternalID: number,
    search?: string,
  ): Promise<Res<ThemeGroup[]>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeGroupEntity,
    )

    let selectQueryBuilder = repository.createQueryBuilder('ThemeGroup')

    selectQueryBuilder = selectQueryBuilder.where(
      'ThemeGroup.companyInternalID = :companyInternalID',
      {
        companyInternalID,
      },
    )

    if (search && search.trim() !== '') {
      selectQueryBuilder = selectQueryBuilder.andWhere(
        "to_tsvector('portuguese', ThemeGroup.name) @@ to_tsquery('portuguese', :search)",
        {
          search,
        },
      )
    }

    const [error, themeGroups] = await asyncResult(selectQueryBuilder.getMany())
    if (error) return [parseErrorType(error)]

    return [undefined, themeGroups.map((themeGroup) => themeGroup.model)]
  }

  async delete(ctx: Context, id: string): Promise<Result<void>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ThemeGroupEntity,
      )
      await repository.update({ id }, { endDate: new Date() })
      return Result.empty()
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async toggle(
    ctx: Context,
    id: string,
    isActive: boolean,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const endDate = isActive ? null : new Date()

    const [error] = await asyncResult(
      entityManager.query('UPDATE tgrupotema SET dataf = $1 WHERE tuuid = $2', [
        endDate,
        id,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
