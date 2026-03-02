import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  asyncResult,
  Context,
  emptyResult,
  Errors,
  Filter,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { Session, SessionDAO } from '@/domain/Session'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { SessionEntity } from './Session.entity'

@Injectable()
export class SessionRepository implements SessionDAO {
  constructor(private readonly dataSource: DataSource) {}

  async create(ctx: Context, input: Session): PromisedResult<Session> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      SessionEntity,
    )
    const [error] = await asyncResult(repository.save(input))
    if (error) return [parseErrorType(error)]
    return this.fetchOne(ctx, { id: input.id })
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Session>,
  ): PromisedResult<Session> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      SessionEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [error, row] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, row.model]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Session>,
  ): PromisedResult<Session[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      SessionEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [error, rows] = await asyncResult(
      repository.find({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, rows.map((row) => row.model)]
  }

  async delete(ctx: Context, ids: string[]): PromisedResult<void> {
    const [error, existingSessions] = await this.fetchMany(ctx, {
      id: {
        In: ids,
      },
    })
    if (error) {
      if (Errors.matchError(error, ResourceNotFoundError)) {
        return emptyResult
      }
      return [error]
    }

    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      SessionEntity,
    )
    for (let i = 0; i < existingSessions.length; i++) {
      const [deleteError] = await asyncResult(
        repository.save({ ...existingSessions[i], expiredAt: new Date() }),
      )
      if (deleteError) return [parseErrorType(deleteError)]
    }
    return emptyResult
  }
}
