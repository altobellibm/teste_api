import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Context, PromisedResult, asyncResult, emptyResult } from '@/domain'
import { Quote, QuoteDAO, QuoteType } from '@/domain/Quote'
import { getEntityManager } from '@/infra/modules/sql'
import { parseErrorType } from '../../shared'
import { QuoteEntity } from '.'

@Injectable()
export class QuoteRepository implements QuoteDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, quote: Quote): PromisedResult<Quote> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      QuoteEntity,
    )

    const entity = QuoteEntity.fromModel(quote)
    const [error, savedEntity] = await asyncResult(repository.save(entity))
    if (error) return [parseErrorType(error)]
    return [undefined, savedEntity.model]
  }

  async fetchByCompanyId(
    ctx: Context,
    companyId: string,
  ): PromisedResult<Quote[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      QuoteEntity,
    )

    const [error, entities] = await asyncResult(
      repository.find({
        where: { companyId },
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, entities.map((entity) => entity.model)]
  }

  async update(
    ctx: Context,
    companyId: string,
    type: QuoteType,
    tags: string,
  ): PromisedResult<Quote> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      QuoteEntity,
    )

    const [updateError] = await asyncResult(
      repository.update({ companyId, type }, { tags }),
    )
    if (updateError) return [parseErrorType(updateError)]

    const [fetchError, updatedEntity] = await asyncResult(
      repository.findOne({
        where: { companyId, type },
      }),
    )
    if (fetchError) return [parseErrorType(fetchError)]
    if (!updatedEntity) return [new Error('Quote not found after update')]

    return [undefined, updatedEntity.model]
  }

  async delete(
    ctx: Context,
    companyId: string,
    type: QuoteType,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      QuoteEntity,
    )

    const [error] = await asyncResult(
      repository.delete({
        companyId,
        type,
      }),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async deleteByCompanyId(
    ctx: Context,
    companyId: string,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      QuoteEntity,
    )

    const [error] = await asyncResult(repository.delete({ companyId }))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }
}
