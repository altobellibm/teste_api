import type { Response } from 'express'

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Inject,
  InternalServerErrorException,
  Param,
  Query,
  Res,
} from '@nestjs/common'

import {
  CreateReport,
  Paged,
  Report,
  ReportMonitoringType,
  ReportType,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { Context, Paginator } from '@/domain'

import { Logger } from '@/domain/shared/Logger'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { BatchDeleteReportsSchema, CreateReportSchema } from './Reports.schemas'
import { ReportsService } from './Reports.service'
import { getPaginator } from '@/infra/utils/requests'

type ListInput = {
  companyID: string
  startDate?: string
  type?: ReportType
  monitoringType?: ReportMonitoringType
}

@Controller('/companies/:companyID/reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
  ) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreateReport(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: CreateReport,
  ): Promise<Report> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateReportSchema.safeParse(request)
    if (validation.error) {
      this.logger.error(ctx, 'erro ao validar requisição', validation.error)
      throw new BadRequestException('Erro ao processar requisição!')
    }
    const [error, report] = await this.reportsService.createReport(
      ctx,
      companyID,
      validation.data,
    )
    if (error) {
      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao processar a requisição',
      )
    }
    return report
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('startDate') startDate: string,
    @Query('monitoringType') type: ReportType,
    @Query('type') monitoringType: ReportMonitoringType,
    @Query('page') page: number = 0,
    @Query('size') size: number = 11,
    @Query('orderBy') orderBy: string = 'startDate:DESC',
  ): Promise<Paged<Report>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Report> = getPaginator<Report>(
      page,
      size,
      orderBy,
    )

    const input: ListInput = {
      companyID,
      startDate,
      type,
      monitoringType,
    }
    return this.reportsService.list(ctx, input, paginator)
  }

  @Endpoint({
    path: '/download/:reportID',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleDownload(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('reportID') reportID: string,
    @Res({ passthrough: true }) httpResponse: Response,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const report = await this.reportsService.getDetails(
      ctx,
      companyID,
      reportID,
    )

    httpResponse.setHeader(
      'Content-Disposition',
      `attachment; filename=${report.fileName}`,
    )

    httpResponse.redirect(report.fileLink ?? '')
  }

  @Endpoint({
    path: '/details',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetDetail(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('reportID') reportID: string,
  ): Promise<Report> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.reportsService.getDetails(ctx, companyID, reportID)
  }

  @Endpoint({
    path: '/batch',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleBatchDeleteReports(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: { reportIds: string[] },
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = BatchDeleteReportsSchema.safeParse(request)
    if (!validation.success) {
      throw new BadRequestException(
        validation.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    return this.reportsService.batchDeleteReports(
      ctx,
      companyID,
      validation.data.reportIds,
    )
  }
}
