import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
} from '@/infra/modules/sql'

import {
  BaseModel,
  Context,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
  asyncResult,
} from '@/domain'
import { CompanyChannel, CompanyChannelDAO } from '@/domain/Channel'

import { CompanyChannelES } from './CompanyChannel.es'

@Injectable()
export class CompanyChannelRepository implements CompanyChannelDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    input: BaseModel<CompanyChannel>,
  ): Promise<Result<CompanyChannel>> {
    try {
      const repository = getEntityManager(
        ctx,
        this.dataSource,
      ).getRepository<CompanyChannel>(CompanyChannelES)
      const savedCompanyChannel = await repository.save(input)
      return Result.from(savedCompanyChannel)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async find(ctx: Context, id: string): Promise<Result<CompanyChannel>> {
    try {
      const repository = getEntityManager(
        ctx,
        this.dataSource,
      ).getRepository<CompanyChannel>(CompanyChannelES)
      const companyChannel = await repository.findOneBy({ id })
      if (!companyChannel) {
        return Result.empty()
      }
      return Result.from(companyChannel)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async fetchMany(
    ctx: Context,
    filter: Partial<CompanyChannel>,
    paginator?: Paginator<CompanyChannel>,
  ): PromisedResult<Paginated<CompanyChannel>> {
    const repository = getEntityManager(
      ctx,
      this.dataSource,
    ).getRepository<CompanyChannel>(CompanyChannelES)
    const [countError, count] = await asyncResult(repository.countBy(filter))
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]
    const [error, companyChannels] = await asyncResult(
      repository.find({
        where: filter,
        order: paginator?.order,
        take: paginator?.limit,
        skip: paginator?.offset,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, [count, companyChannels]]
  }

  async delete(ctx: Context, id: string): Promise<Result<void>> {
    try {
      const repository = getEntityManager(
        ctx,
        this.dataSource,
      ).getRepository<CompanyChannel>(CompanyChannelES)
      await repository.delete({ id })
      return Result.empty()
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }
}
