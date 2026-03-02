import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'

import { getEntityManager } from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  PromisedResult,
} from '@/domain'
import {
  PromptFocus,
  PromptFocusDAO,
  FocusCategory,
} from '@/domain/PromptFocus'

import { parseErrorType } from '../../shared'
import { PromptFocusEntity } from './PromptFocus.entity'

@Injectable()
export class PromptFocusRepository implements PromptFocusDAO {
  constructor(private readonly dataSource: DataSource) {}

  async saveMany(
    ctx: Context,
    focuses: BaseModel<PromptFocus>[],
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptFocusEntity,
    )

    const batchSize = 50
    for (let i = 0; i < focuses.length; i += batchSize) {
      const batch = focuses.slice(i, i + batchSize)
      const entities = batch.map((focus) => repository.create(focus))

      const [error] = await asyncResult(
        repository.save(entities, { chunk: batchSize }),
      )
      if (error) return [parseErrorType(error)]
    }

    return emptyResult
  }

  async fetchByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<PromptFocus[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptFocusEntity,
    )

    const [error, entities] = await asyncResult(
      repository.find({
        where: { companyID },
        order: { focusCategory: 'ASC', focus: 'ASC' },
      }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, entities.map((entity) => entity.model)]
  }

  async deleteByCompanyAndCategory(
    ctx: Context,
    companyID: string,
    focusCategory?: FocusCategory,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptFocusEntity,
    )

    const where: any = { companyID }
    if (focusCategory) where.focusCategory = focusCategory

    const [error] = await asyncResult(repository.delete(where))
    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async deleteByCompanyAndCategoryAndDataSource(
    ctx: Context,
    companyID: string,
    focusCategory: FocusCategory,
    dataSourceID: number,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      PromptFocusEntity,
    )

    const [error] = await asyncResult(
      repository.delete({
        companyID,
        focusCategory,
        dataSourceID,
      }),
    )

    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchByCompany(
    ctx: Context,
    companyID: string,
  ): PromisedResult<PromptFocus[]> {
    return this.fetchByCompanyID(ctx, companyID)
  }
}
