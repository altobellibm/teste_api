import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import { getEntityManager, parseErrorType } from '@/infra/modules/sql'

import { ApplicationError } from '@/logic/shared'

import {
  asyncResult,
  BaseModel,
  Context,
  emptyResult,
  Errors,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import {
  CompanyMaker,
  CompanyMakerDAO,
  MakerStatus,
} from '@/domain/CompanyMaker'

import { CompanyMakerDTO } from './CompanyMaker.dto'
import { CompanyMakerEntity } from './CompanyMaker.entity'

@Injectable()
export class CompanyMakerRepository implements CompanyMakerDAO {
  constructor(private readonly dataSource: DataSource) {}

  async create(
    ctx: Context,
    report: BaseModel<CompanyMaker>,
  ): PromisedResult<void> {
    const repo = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyMakerEntity,
    )
    const [error, existingCompanyMaker] = await asyncResult(
      repo.findOneByOrFail({ companyID: report.companyID }),
    )
    if (error) {
      if (!Errors.matchError(parseErrorType(error), ResourceNotFoundError)) {
        return [error]
      }
    }
    if (existingCompanyMaker) {
      return [new ApplicationError('Maker já inserido')]
    }
    const [insertError] = await asyncResult(repo.save(report))
    if (insertError) {
      return [parseErrorType(insertError)]
    }
    return emptyResult
  }

  async delete(ctx: Context, companyId: string): PromisedResult<void> {
    const repository = getEntityManager(
      ctx,
      this.dataSource,
    ).getRepository<CompanyMaker>(CompanyMakerEntity)
    const [error] = await asyncResult(
      repository.delete({ companyID: companyId }),
    )
    if (error) return [parseErrorType(error)]
    return emptyResult
  }

  async shouldEnableCompany(
    ctx: Context,
    companyId: string,
  ): PromisedResult<MakerStatus> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const result = await entityManager.query(
      `SELECT * FROM control.ui_get_maker_status($1);`,
      [companyId],
    )

    if (!result || result.length === 0) return [undefined, MakerStatus.OK]

    const makerStatus = result[0]

    if (makerStatus.button_enable) return [undefined, MakerStatus.OK]
    else if (!makerStatus.button_enable && makerStatus.color === 'orange')
      return [undefined, MakerStatus.PROCESSING]
    else if (!makerStatus.button_enable && makerStatus.color === 'red')
      return [undefined, MakerStatus.ERROR]
    else throw new ApplicationError('Invalid status')
  }

  async fetchOne(
    ctx: Context,
    companyID: string,
  ): PromisedResult<CompanyMaker> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyMakerEntity,
    )
    const [error, row] = await asyncResult(
      repository.findOneByOrFail({ companyID }),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, row.model]
  }

  async fetchMany(ctx: Context, companyID: string): PromisedResult<any[]> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, elements] = await asyncResult(
      entityManager.query('SELECT * FROM control.fetchMakerInfo($1)', [
        companyID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    return [
      undefined,
      elements.map((element: any) => new CompanyMakerDTO(element)),
    ]
  }
}
