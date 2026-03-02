import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  Param,
  Query,
} from '@nestjs/common'

import { Context } from '@/domain'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import {
  CheckClassificationTestViabilityRequest,
  CheckClassificationTestViabilityResponse,
  ClassificationTestDataSource,
  ClassificationTestResponse,
  ClassificationTestStage,
  CreateClassificationTestRequest,
} from '@shared/models'
import {
  CheckViabilitySchema,
  CreateClassificationTestSchema,
} from './ClassificationTest.schemas'
import { ClassificationTestService } from './ClassificationTest.service'

@Controller('/companies/:companyID/classification-tests')
export class ClassificationTestController {
  constructor(private readonly service: ClassificationTestService) {}

  @Endpoint({
    path: '/check-viability',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleCheckViability(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('dataSources') dataSources: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('stages') stages: string,
  ): Promise<CheckClassificationTestViabilityResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const request: CheckClassificationTestViabilityRequest = {
      companyID,
      dataSources: dataSources.split(',') as ClassificationTestDataSource[],
      startDate,
      endDate,
      stages: stages.split(',') as ClassificationTestStage[],
    }

    const validation = CheckViabilitySchema.safeParse(request)
    if (validation.error) {
      console.error('Validation error:', validation.error)
      throw new BadRequestException({
        message: 'Erro de validação',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    const [error, result] = await this.service.checkViability(
      ctx,
      validation.data,
    )
    if (error) {
      console.error('Service error:', error)
      throw new InternalServerErrorException(
        'Erro ao verificar viabilidade do teste',
      )
    }

    return result
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: CreateClassificationTestRequest,
  ): Promise<ClassificationTestResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()
    const requestWithCompanyID = { ...request, companyID }

    const validation =
      CreateClassificationTestSchema.safeParse(requestWithCompanyID)
    if (validation.error) {
      console.error('Validation error:', validation.error)
      throw new BadRequestException({
        message: 'Erro de validação',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    const [error, test] = await this.service.create(ctx, validation.data)
    if (error) {
      console.error('Service error:', error)
      if (error.message.includes('Falha ao enviar')) {
        throw new InternalServerErrorException({
          message: 'Falha ao processar teste de classificação',
          details: error.message,
        })
      }

      throw new InternalServerErrorException(
        'Ocorreu um erro desconhecido ao processar a requisição',
      )
    }

    return test
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
  ): Promise<ClassificationTestResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()
    return this.service.getByCompanyIDWithQueueSync(ctx, companyID)
  }

  @Endpoint({
    path: '/sync-queue',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSyncQueue(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
  ): Promise<{ updated: number }> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const updated = await this.service.syncQueue(ctx)
    return { updated }
  }

  @Endpoint({
    path: '/sync-and-list',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSyncAndList(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
  ): Promise<{ tests: ClassificationTestResponse[]; updated: number }> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const result = await this.service.syncQueueAndReturnTests(ctx, companyID)
    return result
  }

  @Endpoint({
    path: '/:testId/download',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleDownloadResult(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('testId') testId: string,
  ): Promise<{ url: string }> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const url = await this.service.getResultDownloadUrl(ctx, testId)
    return { url }
  }
}
