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
import { KeyMessage, KeyMessageDAO } from '@/domain/KeyMessage'

import { KeyMessageEntity } from './KeyMessage.entity'

@Injectable()
export class KeyMessageRepository implements KeyMessageDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    keyMessage: BaseModel<KeyMessage>,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.save(KeyMessageEntity, keyMessage),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<KeyMessage>,
  ): PromisedResult<KeyMessage> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      KeyMessageEntity,
    )
    const [error, keyMessage] = await asyncResult(
      repository.findOneOrFail({ where: TypeOrmFilterAdapter.adapt(filter) }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, keyMessage.model]
  }

  async find(ctx: Context, id: string): Promise<Result<KeyMessage>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        KeyMessageEntity,
      )
      const [companyIDStr, message] = id.split('|')
      const companyInternalID = parseInt(companyIDStr, 10)
      const keyMessage = await repository.findOneBy({
        companyInternalID,
        message,
      })
      if (!keyMessage) {
        return Result.empty()
      }
      return Result.from(keyMessage.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<KeyMessage>,
    paginator?: Paginator<KeyMessage>,
  ): PromisedResult<Paginated<KeyMessage>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      KeyMessageEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, keyMessages] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order || { messageOrder: 'ASC' },
      }),
    )
    if (error) return [parseErrorType(error)]
    const filteredKeyMessages = keyMessages.filter(
      (km) => km.message !== 'DEFAULT',
    )
    const filteredTotal =
      total - (keyMessages.length - filteredKeyMessages.length)

    return [
      undefined,
      [filteredTotal, filteredKeyMessages.map((km) => km.model)],
    ]
  }

  async toggleActive(
    ctx: Context,
    companyID: number,
    message: string,
    dataSourceID: number,
    isActive: boolean,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      KeyMessageEntity,
    )

    let updateData: Partial<KeyMessageEntity>

    if (isActive) {
      updateData = {
        endDate: null,
        startDate: new Date(),
      }
    } else {
      updateData = {
        endDate: new Date(),
      }
    }

    const [error] = await asyncResult(
      repository.update(
        { companyInternalID: companyID, message, dataSourceID },
        updateData,
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async update(
    ctx: Context,
    input: Partial<KeyMessage>,
  ): PromisedResult<KeyMessage> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      KeyMessageEntity,
    )

    const updateData: any = {}
    if (typeof input.rules !== 'undefined') {
      updateData.rules = input.rules
    }
    if (typeof input.exclusionRules !== 'undefined') {
      updateData.exclusionRules = input.exclusionRules
    }

    const [updateError] = await asyncResult(
      repository.update(
        {
          companyInternalID: input.companyInternalID,
          message: input.message,
          dataSourceID: input.dataSourceID,
        },
        updateData,
      ),
    )
    if (updateError) return [parseErrorType(updateError)]

    const [fetchError, keyMessage] = await asyncResult(
      repository.findOneOrFail({
        where: {
          companyInternalID: input.companyInternalID,
          message: input.message,
          dataSourceID: input.dataSourceID,
        },
      }),
    )
    if (fetchError) return [parseErrorType(fetchError)]
    return [undefined, keyMessage.model]
  }
}
