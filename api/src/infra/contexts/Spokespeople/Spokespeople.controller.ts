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
  CreateSpokespersonRequest,
  Paged,
  SpokespersonResponse,
  ToggleSpokespersonRequest,
  UpdateSpokespersonRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context } from '@/domain'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import {
  CreateSpokesPersonSchema,
  UpdateSpokesPersonSchema,
} from './Spokespeople.schema'
import { SpokespeopleService } from './Spokespeople.service'

type SpokespeopleFields = { name: string; pj: boolean }
@Controller('spokespersons')
export class SpokespeopleController {
  constructor(private readonly service: SpokespeopleService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreateSpokesperson(
    @RequestContext() ctx: Context,
    @Body() request: CreateSpokespersonRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateSpokesPersonSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.service.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateSpokesperson(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: UpdateSpokespersonRequest,
  ): Promise<SpokespersonResponse> {
    const validation = UpdateSpokesPersonSchema.safeParse(request)
    if (validation.error)
      throw new BadRequestException(validation.error.message)

    return this.service.update(ctx, id, validation.data)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.CREATED,
  })
  async handleListAll(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('page') page: number,
    @Query('size') size: number,
    @Query('orderBy') orderBy: string,
    @Query('onlyActive') onlyActive: string,
  ): Promise<Paged<SpokespersonResponse>> {
    const paginator = getPaginator<SpokespeopleFields>(page, size, orderBy)

    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.list(ctx, companyID, paginator, onlyActive === 'true')
  }

  @Endpoint({
    path: '/:id/toggle',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleToggleSpokesperson(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: ToggleSpokespersonRequest,
  ): Promise<void> {
    return this.service.toggle(ctx, id, request.isActive)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleDeleteSpokesperson(
    @Param('id') id: string,
    @RequestContext() ctx: Context,
  ): Promise<void> {
    return this.service.delete(ctx, id)
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchOptions(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
  ): Promise<{ text: string; value: number }[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.getSearchOptions(ctx, companyID)
  }
}
