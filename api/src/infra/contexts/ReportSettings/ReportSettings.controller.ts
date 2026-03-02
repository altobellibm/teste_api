import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import { ReportSettingResponse } from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { Context } from '@/domain'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { UpdateReportSettingRequest } from '@shared/models'
import { UpdateReportSettingSchema } from './ReportSettings.schemas'
import { ReportSettingsService } from './ReportSettings.service'

@Controller('companies/:companyID/report-settings')
export class ReportSettingsController {
  constructor(private readonly reportSettingsService: ReportSettingsService) {}

  @Endpoint({
    path: '/:settingID',
    method: HttpMethod.GET,
    responseCode: HttpStatus.CREATED,
  })
  async handleGetCompanyReportSettings(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('settingID') settingID: string,
    @Query('dataSourceType') dataSourceType: string,
    @Query('monitoringType') monitoringType: string,
    @Query('slide') slide: string = '0',
  ): Promise<ReportSettingResponse | undefined> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    if (
      !monitoringType ||
      !monitoringType.length ||
      !dataSourceType ||
      !dataSourceType.length
    ) {
      throw new BadRequestException(
        'Necessário informar a periodicidade e o datasource',
      )
    }
    const currentSlide = Number(slide)
    return this.reportSettingsService.listAllReportSettings(
      ctx,
      companyID,
      settingID,
      dataSourceType,
      monitoringType,
      currentSlide > 0 ? currentSlide - 1 : 0,
    )
  }

  @Endpoint({
    path: '/:settingID',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleUpdateReportSettings(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('settingID') settingID: string,
    @Body() request: UpdateReportSettingRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const schema = UpdateReportSettingSchema.safeParse(request)
    if (schema.error) {
      throw new BadRequestException(schema.error.message)
    }

    return this.reportSettingsService.updateSlide(
      ctx,
      companyID,
      settingID,
      request,
    )
  }
}
