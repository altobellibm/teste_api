import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { ReportSettingResponse } from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  ReportSetting,
  ReportSettingsDAO,
  ReportSlide,
  Slide,
} from '@/domain/ReportSetting'
import { StorageProvider, Str } from '@/domain/shared'
import { ConfigService as CfgSvc } from '@nestjs/config'
import { Errors } from '@shared/errors'
import { UpdateReportSettingRequest } from '@shared/models'

@Injectable()
export class ReportSettingsService {
  constructor(
    private readonly cfgSvc: CfgSvc,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.ReportSettingsDAO)
    private readonly reportSettingsDAO: ReportSettingsDAO,
    @Inject(InjectionKeys.StorageProvider)
    private readonly storageProvider: StorageProvider,
  ) {}

  async listAllReportSettings(
    ctx: Context,
    companyID: string,
    settingID: string,
    dataSourceType: string,
    monitoringType: string,
    slide: number,
  ): Promise<ReportSettingResponse | undefined> {
    const settings = await this.getSettings(
      ctx,
      companyID,
      settingID,
      dataSourceType,
      monitoringType,
    )
    if (!settings) return

    const [reportSettings, availableReportSettings] = settings

    const currentSlide = availableReportSettings[slide]
    const removableThemes = currentSlide.customOptions!.removeThemes?.sort(
      (i1, i2) => {
        const valueA = Object.values(i1)[0]
        const valueB = Object.values(i2)[0]
        return valueA.localeCompare(valueB)
      },
    )
    const constraintIDs = currentSlide.customOptions!.constraintIDs?.sort(
      (i1, i2) => {
        const valueA = Object.values(i1)[0]
        const valueB = Object.values(i2)[0]
        return valueA.localeCompare(valueB)
      },
    )

    const response: ReportSettingResponse = {
      id: reportSettings.id,
      slideID: currentSlide.slideID,
      screenID: currentSlide.customOptions!.screenID,
      slidesCount: availableReportSettings.length,
      dataSourceType,
      monitoringType,
      removableThemes: removableThemes?.map((theme) => {
        const obj = Object.keys(theme)[0]
        return {
          text: Str.from(theme[obj]).initCap,
          value: obj,
        }
      }),
      spokepeople: constraintIDs?.map((constraint) => {
        const obj = Object.keys(constraint)[0]
        return {
          text: Str.from(constraint[obj]).initCap,
          value: obj,
        }
      }),
      removedThemes: currentSlide.param?.removeThemes,
      spokepersonID: currentSlide.param?.constraintID,
    }
    if (currentSlide.slideImage) {
      const [error, file] = await this.storageProvider.get(
        ctx,
        currentSlide.slideImage,
      )
      if (error) throw new InternalServerErrorException()
      const fileAsString = file.toString('base64')
      response.slideImage = `data:image/png;base64,${fileAsString}`
    }

    return response
  }

  async updateSlide(
    ctx: Context,
    companyID: string,
    settingID: string,
    request: UpdateReportSettingRequest,
  ): Promise<void> {
    const [cError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (cError) {
      if (Errors.matchError(cError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const settings = await this.getSettings(
      ctx,
      companyID,
      settingID,
      request.dataSourceType,
      request.monitoringType,
    )
    if (!settings) throw new BadRequestException()

    const [, slides] = settings
    const filteredSlides = slides.filter(
      (slide): boolean => slide.customOptions?.screenID === request.screenID,
    )

    if (filteredSlides.length !== 1) {
      throw new BadRequestException()
    }

    const currentSlide = filteredSlides[0]
    if (!currentSlide) throw new BadRequestException()

    if (request.removedThemes?.length) {
      const removableThemes = currentSlide.customOptions?.removeThemes?.map(
        (slide) => Number(Object.keys(slide)[0]),
      )
      if (!removableThemes?.length) {
        throw new BadRequestException()
      }

      /**
       * Verificar existência usando Array.includes possui complexidade linear [O(n)],
       * enquanto fazer a mesma busca usando um Set, possui complexidade constante [O(1)]
       */
      const comparisonTable = new Set(removableThemes)
      if (!request.removedThemes.every((theme) => comparisonTable.has(theme))) {
        throw new BadRequestException()
      }
    }

    const [error] = await this.reportSettingsDAO.update({
      settingID,
      companyInternalID: company.internalID,
      monitoringType: request.monitoringType,
      dataSourceType: request.dataSourceType,
      slideID: request.slideID,
      screenID: request.screenID,
      removedThemes: request.removedThemes,
      spokeperson: request.spokeperson,
    })
    if (error) {
      if (Errors.matchError(error, ResourceNotFoundError)) {
        throw new NotFoundException(`Relatório ${settingID} não encontrado!`)
      }
      throw new InternalServerErrorException()
    }
  }

  private async getSettings(
    ctx: Context,
    companyID: string,
    settingID: string,
    dataSourceType: string,
    monitoringType: string,
  ): Promise<[ReportSetting, Slide[]] | undefined> {
    const [cError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (cError) {
      if (Errors.matchError(cError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }
    const [error, settings] = await this.reportSettingsDAO.fetch(settingID)
    if (error) {
      if (!Errors.matchError(error, ResourceNotFoundError)) {
        throw new InternalServerErrorException()
      }
      return
    }
    if (settings.companyInternalID !== company.internalID) {
      throw new BadRequestException(
        'Relatório não pertence à empresa informada',
      )
    }
    const dataSourcedReports: ReportSlide = settings[dataSourceType]
    const monitoredReports: Slide[] = dataSourcedReports[monitoringType]
    return [settings, monitoredReports.filter((item: Slide) => item.customize)]
  }
}
