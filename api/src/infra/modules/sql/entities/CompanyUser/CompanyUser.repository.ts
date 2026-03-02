import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  asyncResult,
  Context,
  emptyPage,
  emptyPagination,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'
import {
  CompanyUser,
  CompanyUserFull,
  CompanyUsersDAO,
} from '@/domain/CompanyUsers'
import { BaseModel, emptyResult, Filter, KeyValue } from '@/domain/shared'

import { CompanyUserEntity } from './CompanyUser.entity'

@Injectable()
export class CompanyUsersRepository implements CompanyUsersDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    input: BaseModel<CompanyUser>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyUserEntity,
    )
    const [error] = await asyncResult(repository.save(input))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchAll(
    ctx: Context,
    userID: string,
    paginator: Paginator<CompanyUserFull>,
  ): PromisedResult<Paginated<CompanyUserFull>> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [countError, totals] = await asyncResult(
      entityManager.query<{ count: number }[]>(
        'SELECT COUNT(*) FROM control.fetch_companies($1)',
        [userID],
      ),
    )
    if (countError) return [parseErrorType(countError)]
    if (!totals?.length) return emptyPagination
    const [{ count }] = totals
    if (!count) return emptyPagination
    const [error, rows] = await asyncResult(
      entityManager.query<any[]>(
        `SELECT * FROM control.fetch_companies($1) LIMIT $2 OFFSET $3
        `,
        [userID, paginator.limit, paginator.offset],
      ),
    )
    if (error) return [parseErrorType(error)]
    if (!rows.length) return emptyPage(count)
    return [
      undefined,
      [
        count,
        rows.map((row): CompanyUserFull => CompanyUserEntity.buildFull(row)),
      ],
    ]
  }

  async fetchCompanies(
    ctx: Context,
    userID: string,
  ): PromisedResult<KeyValue<string>[]> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, rows] = await asyncResult(
      entityManager.query<{ name: string; company_id: string }[]>(
        `SELECT * FROM control.fetch_user_companies($1)`,
        [userID],
      ),
    )
    if (error) return [parseErrorType(error)]
    return [
      undefined,
      rows.map(
        (row): KeyValue<string> => ({
          key: row.company_id,
          value: row.name,
        }),
      ),
    ]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<CompanyUser>,
    paginator?: Paginator<CompanyUser>,
  ): PromisedResult<Paginated<CompanyUser>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyUserEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, companyUsers] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, [total, companyUsers.map((brand) => brand.model)]]
  }

  async fetch(
    ctx: Context,
    filter: Filter<CompanyUser>,
  ): PromisedResult<CompanyUser> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyUserEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [error, entity] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]

    return [undefined, entity.model]
  }

  async delete(
    ctx: Context,
    userID: string,
    companyID: string,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyUserEntity,
    )
    const [error] = await asyncResult(
      repository.delete({
        userID,
        companyID,
      }),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
