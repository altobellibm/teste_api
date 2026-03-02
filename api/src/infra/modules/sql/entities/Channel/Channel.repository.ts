import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseTypeORMError,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyPage,
  emptyPagination,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  Res,
  Result,
} from '@/domain'
import { Channel, ChannelDAO } from '@/domain/Channel'

import { parseErrorType } from '../../shared'

import { filledPage } from '../BaseEntity'

import { ChannelEntity } from './Channel.entity'

@Injectable()
export class ChannelRepository implements ChannelDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: BaseModel<Channel>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error] = await asyncResult(
      entityManager.query(
        'SELECT public.inserircanal($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)',
        [
          input.companyInternalID,
          input.name,
          input.mediaLink,
          input.weight,
          input.id,
          input.roundedLogoID,
          input.thumbnailID,
          input.tier,
          null,
          input.price,
          input.vehicle,
          input.region,
          input.state,
          input.country,
          input.startDate || new Date(),
        ],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async update(ctx: Context, input: Partial<Channel>): PromisedResult<Channel> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
    )

    const queryBuilder = repository.createQueryBuilder()

    const [error] = await asyncResult(
      queryBuilder
        .update(ChannelEntity)
        .set(input)
        .where('id = :id', { id: input.id })
        .execute(),
    )
    if (error) return [parseErrorType(error)]

    const [errorFetch, channel] = await asyncResult(
      repository.findOneOrFail({ where: { id: input.id } }),
    )
    if (errorFetch) return [parseErrorType(errorFetch)]
    return [undefined, channel.model]
  }

  async wizard(ctx: Context, companyInternalID: number): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query<void>(`SELECT FROM public.wizardcanais($1)`, [
        companyInternalID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async synchronize(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query<void>(
        `SELECT FROM public.wizardchronjobupdatecanais($1)`,
        [companyInternalID],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Channel>,
  ): PromisedResult<Channel> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
    )
    const [error, channel] = await asyncResult(
      repository.findOneOrFail({ where: TypeOrmFilterAdapter.adapt(filter) }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, channel.model]
  }

  async find(ctx: Context, id: string): Promise<Result<Channel>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ChannelEntity,
      )
      const channel = await repository.findOneBy({ id })
      if (!channel) {
        return Result.empty()
      }
      return Result.from(channel.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Channel>,
    paginator?: Paginator<Channel>,
  ): PromisedResult<Paginated<Channel>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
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
        relations: {
          father: true,
        },
      }),
    )

    if (fetchError) return [parseErrorType(fetchError)]
    if (!entities) return emptyPage(total)
    return filledPage(total, entities)
  }

  async fetchManyAsKeyValues(
    ctx: Context,
    companyInternalID: number,
    name: string,
  ): PromisedResult<Paginated<Channel>> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    let whereCondition = 'WHERE idempresa = $1'
    const queryParams: string[] = [companyInternalID.toString()]

    if (name && name.trim() !== '') {
      whereCondition += ' AND LOWER(tipoCanal) LIKE LOWER($2)'
      queryParams.push(`%${name}%`)
    }

    const countQuery = `
      SELECT COUNT(*)
      FROM public.dcanal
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
          idcanal, tipoCanal
        FROM public.dcanal
        ${whereCondition}
        ORDER BY tipocanal ASC
        LIMIT 10000`,
        queryParams,
      ),
    )
    if (error) return [parseErrorType(error)]
    const mappedValues = rows.map(
      (row) =>
        ({
          internalID: row.idcanal,
          name: row.tipocanal,
        }) as Channel,
    )
    return [undefined, [total, mappedValues]]
  }

  async search(
    ctx: Context,
    companyInternalID: number,
    search?: string,
  ): Promise<Res<Channel[]>> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    let selectQueryBuilder = entityManager.createQueryBuilder(
      ChannelEntity,
      'Channel',
    )
    selectQueryBuilder = selectQueryBuilder.where(
      'Channel.companyInternalID = :companyInternalID',
      {
        companyInternalID,
      },
    )
    if (search && search.trim() !== '') {
      selectQueryBuilder = selectQueryBuilder.andWhere(
        "to_tsvector('portuguese', Channel.type) @@ to_tsquery('portuguese', :search)",
        {
          search,
        },
      )
    }

    const [error, channels] = await asyncResult(selectQueryBuilder.getMany())
    if (error) return [parseErrorType(error)]

    return [undefined, channels.map((channel) => channel.model)]
  }

  async delete(ctx: Context, id: string): Promise<Result<void>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ChannelEntity,
      )
      await repository.update({ id }, { endDate: new Date() as any })
      return Result.empty()
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async updateWeightByName(
    ctx: Context,
    input: Partial<Channel>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
    )

    let qb = repository
      .createQueryBuilder()
      .update(ChannelEntity)
      .set({ weight: input.weight })
      .where('LOWER(name) = LOWER(:name)', { name: input.name })

    if (input.companyInternalID) {
      qb = qb.andWhere('companyInternalID = :companyID', {
        companyID: input.companyInternalID,
      })
    }

    const [error] = await asyncResult(qb.execute())

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async updateTierWeightByTier(
    ctx: Context,
    input: Partial<Channel>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
    )

    let qb = repository
      .createQueryBuilder()
      .update(ChannelEntity)
      .set({ tierWeight: input.tierWeight })
      .where('tier = :tier', { tier: input.tier })

    if (input.companyInternalID) {
      qb = qb.andWhere('companyInternalID = :companyID', {
        companyID: input.companyInternalID,
      })
    }

    const [error] = await asyncResult(qb.execute())
    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async toggle(
    ctx: Context,
    id: string,
    companyInternalID: number,
    isActive: boolean,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ChannelEntity,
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
