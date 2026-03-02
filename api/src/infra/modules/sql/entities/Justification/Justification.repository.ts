import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyResult,
} from '@/domain'
import {
  Justification,
  JustificationDAO,
  PromptTypeEnum,
} from '@/domain/Justification'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { JustificationEntity } from './Justification.entity'

@Injectable()
export class JustificationRepository implements JustificationDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    justification: BaseModel<Justification>,
  ): PromisedResult<Justification> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, result] = await asyncResult(
      entityManager.save(JustificationEntity, justification),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, result.model]
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Justification>,
  ): PromisedResult<Justification> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      JustificationEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, entity] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, entity.model]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Justification>,
    paginator?: Paginator<Justification>,
  ): PromisedResult<Paginated<Justification>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      JustificationEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, entities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]

    return [undefined, [total, entities.map((entity) => entity.model)]]
  }

  async delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
    promptType: PromptTypeEnum,
  ): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error] = await asyncResult(
      entityManager.delete(JustificationEntity, {
        companyInternalID,
        postID,
        promptType,
      }),
    )
    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async update(
    ctx: Context,
    model: Partial<Justification> & {
      companyInternalID: number
      postID: string
      promptType: PromptTypeEnum
    },
  ): PromisedResult<Justification> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      JustificationEntity,
    )

    const [error] = await asyncResult(
      repository.update(
        {
          companyInternalID: model.companyInternalID,
          postID: model.postID,
          promptType: model.promptType,
        },
        model,
      ),
    )
    if (error) return [parseErrorType(error)]
    const [findError, entity] = await asyncResult(
      repository.findOneOrFail({
        where: {
          companyInternalID: model.companyInternalID,
          postID: model.postID,
        },
      }),
    )
    if (findError) return [parseErrorType(findError)]
    return [undefined, entity]
  }
}
