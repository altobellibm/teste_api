import { DataSource } from 'typeorm'

import { Injectable } from '@nestjs/common'

import { ApplicationError } from '@/logic/shared'

import { Context, PromisedResult, asyncResult } from '@/domain'
import { HealthCheck, HealthCheckDAO } from '@/domain/HealthCheck'

import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'

import { HealthCheckDTO } from './HealthCheck.dto'

@Injectable()
export class HealthCheckRepository implements HealthCheckDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetch(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<HealthCheck> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, elements] = await asyncResult(
      entityManager.query('SELECT * FROM control.healthcheckdomanual($1)', [
        companyInternalID,
      ]),
    )
    if (error) return [parseErrorType(error)]
    if (elements.length !== 1)
      return [new ApplicationError('Falha ao executar healthcheck do manual')]
    const healthCheck = new HealthCheckDTO(elements[0])
    return [undefined, healthCheck.model]
  }

  async fetchBatch(
    ctx: Context,
    companiesInternalIDs: number[],
  ): PromisedResult<HealthCheck[]> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, elements] = await asyncResult(
      entityManager.query(
        'SELECT * FROM control.healthcheckdomanual_batch($1)',
        [companiesInternalIDs],
      ),
    )

    if (error) return [parseErrorType(error)]
    if (elements.length < companiesInternalIDs.length)
      return [new ApplicationError('Falha ao executar healthcheck do manual')]

    const healthChecks: HealthCheck[] = elements.map((rawData: any) => {
      return new HealthCheckDTO({
        healtcheck: rawData.healtcheck,
        marcacheck: rawData.marcacheck,
        grupocheck: rawData.grupocheck,
        temacheck: rawData.temacheck,
        canalcheck: rawData.canalcheck,
        concorrentecheck: rawData.concorrentecheck,
        internocheck: rawData.internocheck,
        makercheck: rawData.makercheck,
        clipadoracheck: rawData.clipadoracheck,
        publicadorcheck: rawData.publicadorcheck,
        promptrulescheck: rawData.promptrulescheck,
        keymessagecheck: rawData.keymessagecheck,
        companyInternalID: rawData.id_empresa,
      }).model
    })

    return [undefined, healthChecks]
  }
}
