import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import {
  CreateReport,
  Paged,
  Report,
  ReportMonitoringType,
  ReportStatus,
  ReportType,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules'
import { IDGenerator } from '@/logic/shared'

import {
  Context,
  EventsProducerProvider,
  Keys,
  Paginator,
  PromisedResult,
  ResourceNotFoundError,
  StgGetUrlInput,
  StorageProvider,
} from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { CompanyMakerDAO } from '@/domain/CompanyMaker'
import { HealthCheckDAO } from '@/domain/HealthCheck'
import { ReportDAO, Report as ReportEntity } from '@/domain/Report'
import { Logger } from '@/domain/shared/Logger'
import { runInTransaction } from '@/infra/modules/sql'
import {
  dateToString,
  extractFileNameFromUrl,
  extractPathFromUrl,
  stringToDate,
} from '@/infra/utils'
import { CreateReportUseCase } from '@/logic/reports'
import { Errors } from '@shared/errors'
import { DataSource } from 'typeorm'
import { ListReportsFilteredOrLastPageUseCase } from '@/logic/reports/ListReportsFilteredOrLastPage.usecase'

export type ListInput = {
  companyID: string
  startDate?: string
  type?: ReportType
  monitoringType?: ReportMonitoringType
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.HealthCheckDAO)
    private readonly healthCheckDAO: HealthCheckDAO,
    @Inject(InjectionKeys.ReportDAO)
    private readonly reportDAO: ReportDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
    @Inject(InjectionKeys.EventBrokerProvider)
    private readonly eventsBrokerProvider: EventsProducerProvider,
    @Inject(InjectionKeys.CompanyMakerDAO)
    private readonly makerDAO: CompanyMakerDAO,
  ) {}

  async createReport(
    ctx: Context,
    companyID: string,
    requestBody: CreateReport,
  ): PromisedResult<Report> {
    const useCase = new CreateReportUseCase({
      idGenerator: this.idGenerator,
      companyDAO: this.companyDAO,
      healthCheckDAO: this.healthCheckDAO,
      reportDAO: this.reportDAO,
      eventsBrokerProvider: this.eventsBrokerProvider,
      makerDAO: this.makerDAO,
    })
    return runInTransaction(
      ctx,
      this.dataSource,
      async (txCtx: Context): PromisedResult<Report> => {
        const [error, report] = await useCase.execute(txCtx, {
          companyID,
          name: requestBody.name,
          type: requestBody.type,
          monitoringType: requestBody.monitoringType,
          startDate: stringToDate(requestBody.startDate),
        })
        if (error) {
          this.logger.error(
            txCtx,
            'ocorreu um erro ao salvar o relatório',
            error,
          )
          return [error]
        }
        const reportResponse: Report = {
          id: report.id,
          companyID: report.companyID,
          name: report.name,
          type: report.type,
          monitoringType: report.monitoringType,
          status: report.status,
          startDate: dateToString(report.startDate),
        }
        return [undefined, reportResponse]
      },
    )
  }

  async list(
    ctx: Context,
    input: ListInput,
    paginator: Paginator<Report>,
  ): Promise<Paged<Report>> {
    const useCase = new ListReportsFilteredOrLastPageUseCase({
      reportDAO: this.reportDAO,
    })

    const [error, paginatedReports] = await useCase.execute(
      ctx,
      input,
      paginator,
    )
    if (error) {
      this.logger.error(ctx, 'erro ao  carregar as empresas', error)
      throw new InternalServerErrorException(
        'ocorreu um erro ao listar as empresas',
      )
    }

    const [total, reports] = paginatedReports

    return {
      total: total,
      elements: await Promise.all(
        reports.map(
          async (report): Promise<Report> => ({
            id: report.id,
            companyID: report.companyID,
            name: report.name,
            type: report.type,
            monitoringType: report.monitoringType,
            status: report.status,
            startDate: dateToString(report.startDate),
            fileLink: await this.getUrl(ctx, report, true),
          }),
        ),
      ),
      pages: Math.ceil(total / paginator.limit),
    }
  }

  async getDetails(
    ctx: Context,
    companyID: string,
    reportID: string,
  ): Promise<Report> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })

    if (companyError) {
      this.logger.error(ctx, 'erro ao carregar empresa', companyError)

      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException('empresa não existente')
      }
    }

    const [error, report] = await this.reportDAO.fetchOne(ctx, reportID)

    if (error) {
      if (!Errors.matchError(error, ResourceNotFoundError)) {
        throw new NotFoundException('relatório não existente')
      }
    }

    if (!report) {
      throw new NotFoundException('relatório não localizado')
    }

    if (!report?.filePath) {
      throw new NotFoundException('geração do relatório não finalizada')
    }

    const url = await this.getUrl(ctx, report)

    if (!url) {
      throw new NotFoundException('relatório não localizado')
    }

    return {
      id: report.id,
      companyID: report.companyID,
      name: report.name,
      type: report.type,
      monitoringType: report.monitoringType,
      status: report.status,
      startDate: dateToString(report.startDate),
      fileLink: await this.getUrl(ctx, report),
      fileName: extractFileNameFromUrl(report.filePath),
    }
  }

  async batchDeleteReports(
    ctx: Context,
    companyId: string,
    reportIds: string[],
  ) {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyId,
    })

    if (companyError) {
      this.logger.error(
        ctx,
        `failed to fetch company ${companyId}`,
        companyError,
      )

      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }

      throw new InternalServerErrorException()
    }

    const [fetchError, reports] = await this.reportDAO.findManyByIds(
      ctx,
      reportIds,
    )

    if (fetchError) {
      this.logger.error(ctx, `failed to fetch reports by ids`, fetchError)

      throw new InternalServerErrorException(
        'Erro ao buscar relatórios para exclusão.',
      )
    }

    const s3UrlsToDelete = reports
      .map((report) => report.filePath)
      .filter((url): url is string => !!url)

    if (s3UrlsToDelete.length > 0) {
      const [deleteStorageError] = await this.storageProvider.deleteMany(
        ctx,
        s3UrlsToDelete,
      )

      if (deleteStorageError) {
        this.logger.error(
          ctx,
          `failed to batch delete archives in bucket`,
          deleteStorageError,
        )

        throw new InternalServerErrorException(
          'Erro ao excluir arquivos em lote.',
        )
      }
    }

    const [deleteReportError] = await this.reportDAO.deleteMany(
      ctx,
      company.id,
      reportIds,
    )

    if (deleteReportError) {
      this.logger.error(
        ctx,
        `failed to batch delete reports`,
        deleteReportError,
      )

      throw new InternalServerErrorException(
        'Erro ao excluir arquivos em lote.',
      )
    }
  }

  private async getUrl(
    ctx: Context,
    report: ReportEntity | undefined,
    ignoreErrors: boolean = false,
  ): Promise<string | undefined> {
    if (!report) {
      if (ignoreErrors) {
        return ''
      }

      throw new NotFoundException('relatório não localizado')
    }

    if (report?.status !== ReportStatus.FINISHED || !report?.filePath) {
      if (ignoreErrors) {
        return ''
      }

      throw new NotFoundException('geração do relatório não finalizada')
    }

    const storageGetInput: StgGetUrlInput = {
      container: Keys.ReportsStorageBucketName,
      key: extractPathFromUrl(String(report.filePath)),
      expires: Keys.ReportsStorageUrlExpiresInSeconds,
    }

    const [errorStorage, url] = await this.storageProvider.getURL(
      ctx,
      storageGetInput,
    )

    if (errorStorage) {
      if (ignoreErrors) {
        return ''
      }

      if (!Errors.matchError(errorStorage, ResourceNotFoundError)) {
        throw new NotFoundException('relatório não existente')
      }
    }

    if (!url) {
      if (ignoreErrors) {
        return ''
      }

      throw new NotFoundException('relatório não existente')
    }

    return url
  }
}
