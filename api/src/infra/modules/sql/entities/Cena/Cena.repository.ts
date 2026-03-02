import {
  Context,
  BaseModel,
  PromisedResult,
  asyncResult,
  emptyResult,
  Result,
  Filter,
  Paginated,
  Paginator,
} from '@/domain'
import { Cena, CenaDAO } from '@/domain/Cena'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { getEntityManager } from '../../utils'
import { CenaEntity } from './Cena.entity'
import { parseErrorType, parseTypeORMError } from '../../shared'
import { TypeOrmFilterAdapter } from '../../filter-adapter'

@Injectable()
export class CenaRepository implements CenaDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, model: BaseModel<Cena>): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CenaEntity,
    )

    if (model.companyID) {
      const [error] = await asyncResult(repository.save(model))

      if (error) return [parseErrorType(error)]

      return emptyResult
    }

    const { ...updateData } = model

    const [error] = await asyncResult(
      repository.update({ dataSourceID: model.dataSourceID }, updateData),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async find(ctx: Context, id: string): Promise<Result<Cena>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        CenaEntity,
      )

      const parsedId = parseInt(id, 10)

      const cena = await repository.findOneBy({
        companyID: parsedId,
      })

      if (!cena) return Result.empty()

      return Result.from(cena.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Cena>,
    paginator: Paginator<Cena>,
  ): PromisedResult<Paginated<Cena>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CenaEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!total) return [undefined, [0, []]]

    const [error, cenas] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, [total, cenas.map((cena) => cena.model)]]
  }
}
