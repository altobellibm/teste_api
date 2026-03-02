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
  CreatePublisherRequest,
  Paged,
  PublisherResponse,
  SearchResponse,
  TogglePublisherRequest,
  UpdatePublisherRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { getPaginator } from '@/infra/utils/requests'

import { Context, Paginator } from '@/domain'
import { Publisher } from '@/domain/Publisher'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { CreatePublisherSchema } from './Publishers.schemas'
import { PublisherService } from './Publishers.service'

@Controller('companies/:companyID/publishers')
export class PublisherController {
  constructor(private readonly publisherService: PublisherService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
  })
  async handlePublisherCreation(
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
    @Body() requestBody: CreatePublisherRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreatePublisherSchema.safeParse(requestBody)
    if (validation.error) throw new BadRequestException()

    return this.publisherService.createPublisher(
      ctx,
      companyID,
      validation.data,
    )
  }

  @Endpoint({
    path: '/wizard',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleInvokeWizard(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.publisherService.invokeWizard(ctx, companyID)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleListPublishers(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('name') name: string = '',
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'type:ASC',
    @Query('onlyActive') onlyActive: string = 'true',
  ): Promise<Paged<PublisherResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Publisher> = getPaginator(page, size, orderBy)
    return this.publisherService.listPublishers(ctx, {
      companyID,
      name,
      paginator,
      onlyActive: onlyActive === 'true',
    })
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchPublishers(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('name') name: string = '',
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'type:ASC',
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Publisher> = getPaginator(page, size, orderBy)
    return this.publisherService.searchPublishers(ctx, {
      companyID,
      name,
      paginator,
    })
  }

  @Endpoint({
    path: '/:publisherID',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleUpdatePublisher(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('publisherID') publisherID: string,
    @Body() request: UpdatePublisherRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.publisherService.updatePublisher(
      ctx,
      companyID,
      publisherID,
      request,
    )
  }

  @Endpoint({
    path: '/:publisherID/toggle',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleTogglePublisher(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('publisherID') publisherID: string,
    @Body() request: TogglePublisherRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.publisherService.togglePublisher(
      ctx,
      companyID,
      publisherID,
      request.isActive,
    )
  }

  @Endpoint({
    path: '/:publisherID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleDeletePublisher(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('publisherID') publisherID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.publisherService.deletePublisher(ctx, companyID, publisherID)
  }
}
