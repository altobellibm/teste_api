import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import {
  ChannelResponse,
  CreateChannelRequest,
  InvokeWizard,
  Paged,
  SearchResponse,
  ToggleChannelRequest,
  UpdateChannelRequest,
} from '@shared/models'

import { InvokeWizardSchema } from '@/infra/contexts/utils'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'

import { Channel } from '@/domain/Channel'
import { Theme } from '@/domain/Theme'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { CreateChannelSchema, UpdateChannelSchema } from './Channels.schemas'
import { ChannelsService } from './Channels.service'

@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreateChannel(
    @RequestContext() ctx: Context,
    @Body() request: CreateChannelRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateChannelSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.channelsService.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateChannel(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: UpdateChannelRequest,
  ): Promise<ChannelResponse> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = UpdateChannelSchema.safeParse(request)
    console.log(validation.error)
    if (validation.error) throw new BadRequestException()

    return this.channelsService.update(ctx, id, validation.data)
  }

  @Endpoint({
    path: '/wizard',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleInvokeWizard(
    @RequestContext() ctx: Context,
    @Body() request: InvokeWizard,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = InvokeWizardSchema.safeParse(request)
    if (validation.error) throw new BadRequestException('Empresa inválida')
    return this.channelsService.invokeWizard(ctx, request.companyID)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('name') name: string,
    @Query('page') page: string,
    @Query('size') size: string,
    @Query('onlyActive') onlyActive: string,
  ): Promise<Paged<ChannelResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Theme> = getPaginator(page, size)
    return this.channelsService.listAllChannels(ctx, {
      companyID,
      name,
      onlyActive: onlyActive === 'true',
      paginator,
    })
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchChannels(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('name') name: string = '',
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Channel> = getPaginator<Channel>(
      page,
      size,
      orderBy,
    )
    return this.channelsService.searchChannels(ctx, {
      companyID,
      name,
      paginator,
    })
  }

  @Endpoint({
    path: '/:id/toggle',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleToggleChannel(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: ToggleChannelRequest,
  ): Promise<void> {
    return this.channelsService.toggle(ctx, id, request.isActive)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleDeleteChannel(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
  ): Promise<void> {
    return this.channelsService.delete(ctx, id)
  }
}
