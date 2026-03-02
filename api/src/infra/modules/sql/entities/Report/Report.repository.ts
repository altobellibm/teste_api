import { DataSource, In } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  asyncResult,
  emptyResult,
} from '@/domain'
import { Report, ReportDAO } from '@/domain/Report'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { ReportEntity } from './Report.entity'

@Injectable()
export class ReportRepository implements ReportDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(ctx: Context, report: BaseModel<Report>): PromisedResult<Report> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ReportEntity,
    )
    const [error, savedReport] = await asyncResult(
      repository.save(report, { reload: true }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, savedReport]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Report>,
    paginator?: Paginator<Report>,
  ): PromisedResult<Paginated<Report>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ReportEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, reportReports] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order,
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!reportReports) return [undefined, [0, []]]
    return [undefined, [count, reportReports.map((report) => report.model)]]
  }

  async fetchOne(ctx: Context, id: string): PromisedResult<Report> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ReportEntity,
    )

    const [error, report] = await asyncResult(
      repository.findOneByOrFail({ id }),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, report.model]
  }

  async deleteMany(
    ctx: Context,
    companyId: string,
    reportIds: string[],
  ): PromisedResult<void> {
    if (reportIds.length === 0) {
      return emptyResult
    }

    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ReportEntity,
    )

    const queryBuilder = repository.createQueryBuilder()

    const [error] = await asyncResult(
      queryBuilder
        .delete()
        .from(ReportEntity)
        .where('id IN (:...reportIds)', { reportIds })
        .andWhere('company_id = :companyId', { companyId })
        .execute(),
    )

    if (error) return [parseErrorType(error)]

    return emptyResult
  }

  async findManyByIds(
    ctx: Context,
    reportIds: string[],
  ): PromisedResult<Report[]> {
    if (!reportIds || reportIds.length === 0) {
      return [undefined, []]
    }

    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ReportEntity,
    )

    const [error, reportEntities] = await asyncResult(
      repository.find({
        where: {
          id: In(reportIds),
        },
      }),
    )

    if (error) {
      return [parseErrorType(error)]
    }

    return [undefined, reportEntities.map((entity) => entity.model)]
  }
}
