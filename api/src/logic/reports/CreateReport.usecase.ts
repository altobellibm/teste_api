import { Context, EventsProducerProvider, Keys, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { Report, ReportDAO, ReportMonitoringTypeInt } from '@/domain/Report'

import { ReportRequestedMessage } from './Report.messages'

import { CompanyMakerDAO } from '@/domain/CompanyMaker'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { ReportStatus } from '@shared/models'
import { ApplicationError, IDGenerator } from '../shared'

type Input = Omit<Report, 'id' | 'status'>

export class CreateReportUseCase {
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly healthCheckDAO: HealthCheckDAO
  private readonly reportDAO: ReportDAO
  private readonly eventsBrokerProvider: EventsProducerProvider
  private readonly makerDAO: CompanyMakerDAO

  constructor(constructor: {
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    healthCheckDAO: HealthCheckDAO
    reportDAO: ReportDAO
    eventsBrokerProvider: EventsProducerProvider
    makerDAO: CompanyMakerDAO
  }) {
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.healthCheckDAO = constructor.healthCheckDAO
    this.reportDAO = constructor.reportDAO
    this.eventsBrokerProvider = constructor.eventsBrokerProvider
    this.makerDAO = constructor.makerDAO
    this.makerDAO = constructor.makerDAO
  }

  async execute(ctx: Context, input: Input): PromisedResult<Report> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) {
      return [
        new ApplicationError(
          `ocorreu um erro ao carregar a empresa ${input.companyID}`,
        ),
      ]
    }

    const [healthCheckError, healthCheck] = await this.healthCheckDAO.fetch(
      ctx,
      company.internalID,
    )
    if (healthCheckError) {
      return [
        new ApplicationError(
          `ocorreu um erro ao executar o health check da empresa ${input.companyID}`,
        ),
      ]
    }
    if (!healthCheck.isHealthy) {
      return [
        new ApplicationError(
          `health check da empresa ${input.companyID} não aprovado!`,
        ),
      ]
    }

    const [error, report] = await this.buildReport(ctx, input)
    if (error) return [error]
    const [makerError, maker] = await this.makerDAO.fetchOne(
      ctx,
      input.companyID,
    )
    if (makerError) return [makerError]

    const reportRequestedMessage: any = {
      reportID: maker.collectionID,
      day: input.startDate.getDate().toString(),
      month: (input.startDate.getMonth() + 1).toString(),
      year: input.startDate.getFullYear().toString(),
      periodicity: input.type.toLowerCase(),
      datasource: ReportMonitoringTypeInt[input.monitoringType],
      export: 'pptx',
      controlID: report.id,
    }
    const [brokerError] =
      await this.eventsBrokerProvider.send<ReportRequestedMessage>(
        ctx,
        Keys.QueueReportRequested,
        reportRequestedMessage,
      )
    if (brokerError) return [brokerError]
    const reportResponse = {
      id: report.id,
      companyID: company.id,
      name: report.name,
      type: report.type,
      monitoringType: report.monitoringType,
      status: ReportStatus.UPLOADED,
      startDate: report.startDate,
      filePath: report.filePath,
    }
    return [undefined, reportResponse]
  }

  private async buildReport(
    ctx: Context,
    input: Input,
  ): PromisedResult<Report> {
    const id = this.idGenerator.deterministic(
      input.companyID,
      input.type,
      input.monitoringType,
      input.name,
      input.startDate,
      new Date(),
      new Date(),
    )
    const [error, report] = await this.reportDAO.save(ctx, {
      ...input,
      id,
      status: ReportStatus.UPLOADED,
    })
    if (error) return [error]
    return [undefined, report]
  }
}
