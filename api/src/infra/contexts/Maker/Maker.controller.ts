import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  Param,
} from '@nestjs/common'

import { Context } from '@/domain'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { CreateMakerRequest, MakerResponse, MakerStatus } from '@shared/models'
import { CreateMakerSchema } from './Maker.schemas'
import { MakerService } from './Maker.service'

@Controller('companies/:companyID/makers')
export class MakerController {
  constructor(private readonly service: MakerService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreateMaker(
    @RequestContext() ctx: Context,
    @Body() request: CreateMakerRequest,
  ): Promise<MakerStatus> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validatedRequest = CreateMakerSchema.safeParse(request)
    if (validatedRequest.error) {
      throw new BadRequestException('Erro ao processar requisição!')
    }
    const [error, status] = await this.service.create(ctx, request)

    if (error) {
      throw new InternalServerErrorException('Erro ao processar requisição!')
    }

    if (status === undefined) {
      throw new InternalServerErrorException('Erro ao processar requisição!')
    }

    return status
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async checkEnable(
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
  ): Promise<MakerStatus> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.checkEnable(ctx, companyID)
  }

  @Endpoint({
    path: '/list',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
  ): Promise<MakerResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.list(ctx, companyID)
  }
}
