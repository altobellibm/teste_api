import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'

import {
  CreateKeyMessageRequest,
  KeyMessageResponse,
  Paged,
  ToggleKeyMessageActiveRequest,
  UpdateKeyMessageRulesRequest,
} from '@shared/models'

import { KeyMessage } from '@/domain/KeyMessage'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { CreateKeyMessageSchema } from './KeyMessages.schemas'
import { KeyMessagesService } from './KeyMessages.service'

@Controller('key-messages')
export class KeyMessagesController {
  constructor(private readonly keyMessagesService: KeyMessagesService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateKeyMessageRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateKeyMessageSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.keyMessagesService.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/:companyID/:message/toggle',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleToggleActive(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('message') message: string,
    @Body() request: ToggleKeyMessageActiveRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const decodedMessage = decodeURIComponent(message)

    return this.keyMessagesService.toggleActive(
      ctx,
      companyID,
      decodedMessage,
      request.dataSourceID,
      request.isActive,
    )
  }

  @Endpoint({
    path: '/:companyID/:message/rules',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateRules(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('message') message: string,
    @Body() request: UpdateKeyMessageRulesRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const decodedMessage = decodeURIComponent(message)

    return this.keyMessagesService.updateRules(
      ctx,
      companyID,
      decodedMessage,
      request.dataSourceIDs,
      request.premises,
      request.exclusionPremisses,
    )
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @Query('company') companyID: string,
    @RequestContext() ctx: Context,
    @Query('page') page: number = 0,
    @Query('size') size: number = 100,
    @Query('orderBy') orderBy: string = 'messageOrder:ASC',
  ): Promise<Paged<KeyMessageResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<KeyMessage> = getPaginator<KeyMessage>(
      page,
      size,
      orderBy,
    )
    return this.keyMessagesService.list(ctx, companyID, paginator)
  }
}
