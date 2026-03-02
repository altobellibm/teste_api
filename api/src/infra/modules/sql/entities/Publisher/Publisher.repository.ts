import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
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
  UnknownError,
} from '@/domain'
import { Publisher, PublisherDAO } from '@/domain/Publisher'

import { PublisherEntity } from './Publisher.entity'

@Injectable()
export class PublisherRepository implements PublisherDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: BaseModel<Publisher>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error] = await asyncResult(
      entityManager.query(
        `SELECT public.inserirpublicador($1, $2, $3, $4, $5, $6, $7)`,
        [
          input.companyInternalID,
          input.type,
          input.weight,
          input.id,
          input.minFollowers,
          input.maxFollowers,
          input.startDate || new Date(),
        ],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async wizard(ctx: Context, companyInternalID: number): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query<void>(`SELECT * FROM public.wizardpublicador($1)`, [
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
        `SELECT FROM public.wizardchronjobupdatepublicador($1)`,
        [companyInternalID],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Publisher>,
  ): PromisedResult<Publisher> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PublisherEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, entity] = await asyncResult(
      repository.findOneOrFail({
        where: adaptedFilter,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, entity]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Publisher>,
    paginator?: Paginator<Publisher>,
  ): PromisedResult<Paginated<Publisher>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PublisherEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!entities?.length) return [undefined, [0, []]]
    return [
      undefined,
      [
        count,
        entities.map(
          (entity: PublisherEntity): Publisher => ({
            id: entity.id,
            internalID: entity.internalID,
            companyInternalID: entity.companyInternalID,
            type: entity.type,
            weight: entity.weight,
            minFollowers: entity.rangeOne,
            maxFollowers: entity.rangeTwo,
            startDate: entity.startDate,
            endDate: entity.endDate,
          }),
        ),
      ],
    ]
  }

  async update(
    ctx: Context,
    input: BaseModel<Publisher>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PublisherEntity,
    )

    const entityData = {
      ...input,
      rangeOne: input.minFollowers,
      rangeTwo: input.maxFollowers,
    }

    delete entityData.minFollowers
    delete entityData.maxFollowers

    const queryBuilder = repository.createQueryBuilder()

    const [error] = await asyncResult(
      queryBuilder
        .update(PublisherEntity)
        .set(entityData)
        .where('id = :id', { id: input.id })
        .execute(),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async delete(ctx: Context, filter: Filter<Publisher>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PublisherEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt<PublisherEntity>(filter)
    if (!adaptedFilter) return [new UnknownError('failed to create filter')]
    const [error] = await asyncResult(
      repository.update(adaptedFilter, { endDate: new Date() }),
    )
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
      PublisherEntity,
    )

    const updateData = isActive ? { endDate: null } : { endDate: new Date() }

    const [error] = await asyncResult(
      repository.update({ id, companyInternalID }, updateData as any),
    )

    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
