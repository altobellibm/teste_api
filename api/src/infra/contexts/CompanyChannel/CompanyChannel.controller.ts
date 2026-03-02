import { Context, Paginator } from '@/domain'
import { UserRole } from '@/domain/User'

import {
  Endpoint,
  GetPaginator,
  HttpMethod,
  RequestContext,
} from '@/infra/utils/decorators'

import {
  CompanyChannelResponse,
  CreateCompanyChannelRequest,
  Paged,
} from '@shared/models'

import {
  BadRequestException,
  Body,
  Controller,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import { CompanyChannel } from '@/domain/Channel'
import { CreateCompanyChannelSchema } from './CompanyChannel.schema'
import { CompanyChannelService } from './CompanyChannel.service'

@Controller('companies/:companyID/channels')
export class CompanyChannelController {
  constructor(private readonly service: CompanyChannelService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleListAll(
    @RequestContext() ctx: Context,
    @Query('companyID') companyID: string,
    @GetPaginator() paginator: Paginator<CompanyChannel>,
  ): Promise<Paged<CompanyChannelResponse>> {
    return this.service.listAll(ctx, companyID, paginator)
  }

  @Endpoint({
    path: '/:channelID',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleCreate(
    @Param('companyID') companyID: string,
    @Param('channelID') channelID: string,
    @RequestContext() ctx: Context,
    @Body() request: CreateCompanyChannelRequest,
  ): Promise<CompanyChannelResponse> {
    const validation = CreateCompanyChannelSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.service.create(ctx, companyID, channelID, validation.data)
  }

  @Endpoint({
    path: '/:channelID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleDelete(
    @Param('channelID') channelID: string,
    @RequestContext() ctx: Context,
  ): Promise<void> {
    return this.service.delete(ctx, channelID)
  }
}
