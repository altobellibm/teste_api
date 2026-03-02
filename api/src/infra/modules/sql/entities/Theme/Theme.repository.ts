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
import { Theme, ThemeDAO, UpdateThemeInput } from '@/domain/Theme'
import { BrandDAO } from '@/domain/Brand'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { Inject } from '@nestjs/common'

import { ThemeEntity } from './Theme.entity'

@Injectable()
export class ThemeRepository implements ThemeDAO {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(InjectionKeys.BrandDAO)
    private readonly brandDAO: BrandDAO,
  ) {}

  async save(ctx: Context, input: BaseModel<Theme>): PromisedResult<void> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error] = await asyncResult(
      entityManager.query(
        'SELECT public.inserirtema($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
        [
          input.companyInternalID,
          input.brandInternalID,
          input.value,
          input.startDate,
          input.themeGroupInternalID,
          input.id,
          input.endDate ?? null,
          input.fatherInternalID ?? null,
          input.terms ?? null,
          input.isStrictDeterministic ?? false,
          input.detectionPremises ?? null,
          input.nonDetectionPremises ?? null,
        ],
      ),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchOne(ctx: Context, id: string): PromisedResult<Theme> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeEntity,
    )
    const [error, theme] = await asyncResult(repository.findOneByOrFail({ id }))
    if (error) return [parseErrorType(error)]
    return [undefined, theme.model]
  }

  async find(ctx: Context, id: string): Promise<Result<Theme>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ThemeEntity,
      )
      const theme = await repository.findOneBy({ id })
      if (!theme) {
        return Result.empty()
      }
      return Result.from(theme.model)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Theme>,
    paginator?: Paginator<Theme>,
  ): PromisedResult<Paginated<Theme>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, themeEntities] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        relations: ['brand', 'group', 'father'],
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!themeEntities?.length) return [undefined, [0, []]]

    const themes = themeEntities.map((theme) => theme.model)
    return [undefined, [count, themes]]
  }

  async delete(ctx: Context, id: string): Promise<Result<void>> {
    try {
      const repository = getEntityManager(ctx, this.dataSource).getRepository(
        ThemeEntity,
      )
      await repository.update({ id }, { endDate: new Date() })
      return Result.empty()
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async update(ctx: Context, input: UpdateThemeInput): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ThemeEntity,
    )

    const queryInput: NodeJS.Dict<string | boolean | number | Date | null> = {}

    if (input.brandID) {
      const [brandError, brand] = await this.brandDAO.fetchOne(ctx, {
        id: input.brandID,
      })
      if (brandError) return [brandError]
      queryInput.brandInternalID = brand.internalID
    }

    if (input.themeGroupInternalID)
      queryInput.themeGroupInternalID = input.themeGroupInternalID
    if (input.isActive != undefined) {
      if (!input.isActive) queryInput.endDate = new Date()
      else {
        queryInput.endDate = null
      }
    }
    if (input.value) queryInput.value = input.value
    if (input.terms !== undefined) queryInput.terms = input.terms || null
    if (input.isStrictDeterministic !== undefined)
      queryInput.isStrictDeterministic = input.isStrictDeterministic
    if (input.detectionPremises !== undefined)
      queryInput.detectionPremises = input.detectionPremises || null
    if (input.nonDetectionPremises !== undefined)
      queryInput.nonDetectionPremises = input.nonDetectionPremises || null

    const queryBuilder = repository.createQueryBuilder()
    const [error] = await asyncResult(
      queryBuilder
        .update(ThemeEntity)
        .set(queryInput)
        .where('id = :id', { id: input.themeID })
        .execute(),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
