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
import {
  InteractionWeight,
  InteractionWeightDAO,
} from '@/domain/InteractionWeight'
import { Injectable } from '@nestjs/common'
import { parseErrorType, parseTypeORMError } from '../../shared'
import { InteractionWeightEntity } from './InteractionWeight.entity'
import { DataSource } from 'typeorm'
import { getEntityManager } from '../../utils'
import { TypeOrmFilterAdapter } from '../../filter-adapter'

@Injectable()
export class InteractionWeightRepository implements InteractionWeightDAO {
  constructor(private readonly dataSource: DataSource) {}

  async update(
    ctx: Context,
    input: BaseModel<InteractionWeight>,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      InteractionWeightEntity,
    )

    const [error] = await asyncResult(
      repository.update(
        {
          network: input.network,
          interaction: input.interaction,
        },
        {
          weight: input.weight,
        },
      ),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async find(
    ctx: Context,
    network: string,
  ): Promise<Result<InteractionWeight>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        InteractionWeightEntity,
      )

      const interactionWeight = await repository.findOneBy({
        network,
      })

      if (!interactionWeight) return Result.empty()

      return Result.from(interactionWeight.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<InteractionWeight>,
    paginator: Paginator<InteractionWeight>,
  ): PromisedResult<Paginated<InteractionWeight>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      InteractionWeightEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, interactionsWeight] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [
      undefined,
      [
        total,
        interactionsWeight.map((interactionWeight) => interactionWeight.model),
      ],
    ]
  }
}
