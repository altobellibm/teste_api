import { DataSource } from 'typeorm'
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
import {
  ClassificationTest,
  ClassificationTestDAO,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'

import { TypeOrmFilterAdapter } from '../../filter-adapter'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { ClassificationTestEntity } from './ClassificationTest.entity'

@Injectable()
export class ClassificationTestRepository implements ClassificationTestDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    test: BaseModel<ClassificationTest>,
  ): PromisedResult<ClassificationTest> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )
    const [error, savedTest] = await asyncResult(
      repository.save(test, { reload: true }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, savedTest]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<ClassificationTest>,
    paginator?: Paginator<ClassificationTest>,
  ): PromisedResult<Paginated<ClassificationTest>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )
    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [countError, count] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )
    if (countError) return [parseErrorType(countError)]
    if (!count) return [undefined, [0, []]]

    const [error, tests] = await asyncResult(
      repository.find({
        where: adaptedFilter,
        take: paginator?.limit,
        skip: paginator?.offset,
        order: paginator?.order || { createdAt: 'DESC' },
      }),
    )

    if (error) return [parseErrorType(error)]
    if (!tests) return [undefined, [0, []]]
    return [undefined, [count, tests.map((test) => test.model)]]
  }

  async fetchOne(ctx: Context, id: string): PromisedResult<ClassificationTest> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )
    const [error, test] = await asyncResult(repository.findOneByOrFail({ id }))
    if (error) return [parseErrorType(error)]
    return [undefined, test.model]
  }

  async fetchByCompanyInternalID(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<ClassificationTest[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )
    const [error, tests] = await asyncResult(
      repository.find({
        where: { companyInternalID },
        order: { createdAt: 'DESC' },
        take: 50,
      }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, tests.map((test) => test.model)]
  }

  async updateStatus(
    ctx: Context,
    id: string,
    status: ClassificationTestStatus,
    errorMessage?: string,
    resultFilePath?: string,
  ): PromisedResult<void> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )

    const updateData: any = { status }

    if (errorMessage) updateData.errorMessage = errorMessage
    if (resultFilePath) updateData.resultFilePath = resultFilePath
    if (
      status === ClassificationTestStatus.FINISHED ||
      status === ClassificationTestStatus.ERROR
    ) {
      updateData.completedAt = new Date()
    }

    const [error] = await asyncResult(repository.update(id, updateData))
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async fetchTimeoutTests(
    ctx: Context,
    olderThan: Date,
  ): PromisedResult<ClassificationTest[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      ClassificationTestEntity,
    )

    const [error, tests] = await asyncResult(
      repository
        .createQueryBuilder('test')
        .where('test.status IN (:...statuses)', {
          statuses: [
            ClassificationTestStatus.PROCESSING,
            ClassificationTestStatus.PENDING,
          ],
        })
        .andWhere('test.datacriacao < :olderThan', { olderThan })
        .getMany(),
    )

    if (error) return [parseErrorType(error)]
    return [undefined, tests.map((test) => test.model)]
  }
}
