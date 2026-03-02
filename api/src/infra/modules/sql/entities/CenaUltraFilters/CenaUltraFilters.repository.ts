import {
  asyncResult,
  Context,
  emptyResult,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
} from '@/domain'
import {
  CenaUltraFilters,
  CenaUltraFiltersDAO,
} from '@/domain/CenaUltraFilters'
import { Injectable } from '@nestjs/common'
import { getEntityManager } from '../../utils'
import { DataSource } from 'typeorm'
import { CenaUltraFiltersEntity } from './CenaUltraFilters.entity'
import { parseErrorType, parseTypeORMError } from '../../shared'
import { TypeOrmFilterAdapter } from '../../filter-adapter'

@Injectable()
export class CenaUltraFiltersRepository implements CenaUltraFiltersDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, model: CenaUltraFilters): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error] = await asyncResult(
      entityManager.save(CenaUltraFiltersEntity, model),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async find(ctx: Context, channel: string): Promise<Result<CenaUltraFilters>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        CenaUltraFiltersEntity,
      )

      const cenaUltraFilters = await repository.findOneBy({
        channel,
      })

      if (!cenaUltraFilters) return Result.empty()

      return Result.from(cenaUltraFilters.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<CenaUltraFilters>,
    paginator: Paginator<CenaUltraFilters>,
  ): PromisedResult<Paginated<CenaUltraFilters>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CenaUltraFiltersEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, ultraFilters] = await asyncResult(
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
      [total, ultraFilters.map((ultraFilter) => ultraFilter.model)],
    ]
  }
}
