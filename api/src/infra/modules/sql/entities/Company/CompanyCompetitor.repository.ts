import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import { getEntityManager, parseErrorType } from '@/infra/modules/sql'

import { asyncResult, Context, emptyResult, PromisedResult } from '@/domain'
import { CompanyCompetitor, CompanyCompetitorDAO } from '@/domain/Company'

import { CompanyCompetitorEntity } from './CompanyCompetitor.entity'

@Injectable()
export class CompanyCompetitorRepository implements CompanyCompetitorDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, input: CompanyCompetitor): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyCompetitorEntity,
    )

    const [error] = await asyncResult(repository.save(input))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
