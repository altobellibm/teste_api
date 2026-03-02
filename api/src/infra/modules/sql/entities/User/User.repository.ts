import { DataSource, FindOptionsWhere } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import { asyncResult, Context, Filter, PromisedResult, Result } from '@/domain'
import { User, UserDAO } from '@/domain/User'

import { UserEntity } from './User.entity'

@Injectable()
export class UserRepository implements UserDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: User): PromisedResult<User> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UserEntity,
    )
    const [error] = await asyncResult(repository.save(input))
    if (error) return [parseErrorType(error)]
    return [undefined, input]
  }

  async fetchOne(ctx: Context, filter: Filter<User>): PromisedResult<User> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UserEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)
    const [error, row] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, row.model]
  }

  async find(ctx: Context, id: string): Promise<Result<User>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        UserEntity,
      )
      const user = await repository.findOneBy({ id })
      if (!user) {
        return Result.empty()
      }
      return Result.from(user.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }
  async findByFilter(
    ctx: Context,
    filter: Partial<User>,
  ): Promise<Result<User>> {
    try {
      const findOptions = this.buildFindOptions(filter)
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        UserEntity,
      )
      const user = await repository.findOneBy(findOptions)
      if (!user) {
        return Result.empty()
      }
      return Result.from(user.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  private buildFindOptions(filter: Partial<User>): FindOptionsWhere<User> {
    const findOptions: FindOptionsWhere<User> = {}
    Object.keys(filter).forEach((key) => {
      findOptions[key] = filter[key]
    })
    return findOptions
  }

  async fetchAll(ctx: Context, userID: string): PromisedResult<User[]> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error, rows] = await asyncResult(
      entityManager.query<UserEntity[]>(
        'SELECT * FROM control.fetch_users($1)',
        [userID],
      ),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, rows.map((row) => UserEntity.build(row))]
  }

  async update(ctx: Context, input: User): PromisedResult<User> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      UserEntity,
    )

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(UserEntity)
        .set(input)
        .where('id = :id', { id: input.id })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, input]
  }
}
