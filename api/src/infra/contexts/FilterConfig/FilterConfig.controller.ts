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
  CreateFilterConfigRequest,
  FilterConfigResponse,
  Paged,
  UpdateFilterConfigRequest,
} from '@shared/models'

import { Context } from '@/domain'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { getPaginator } from '@/infra/utils/requests'

import {
  CreateFilterConfigSchema,
  DeleteFilterConfigSchema,
  GetFilterConfigSchema,
  ListFilterConfigsSchema,
  UpdateFilterConfigSchema,
} from './FilterConfig.schemas'
import { FilterConfigService } from './FilterConfig.service'

@Controller('companies/:companyID/filter-configs')
export class FilterConfigController {
  constructor(private readonly service: FilterConfigService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleListFilterConfigs(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query() query: any,
  ): Promise<Paged<FilterConfigResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = ListFilterConfigsSchema.safeParse({
      ...query,
      companyID,
      userID: ctx.session.userID,
    })
    if (validation.error) throw new BadRequestException()

    const paginator = getPaginator(
      validation.data.page,
      validation.data.size,
      'created:DESC',
    )

    return this.service.listFilterConfigs(ctx, {
      userID: validation.data.userID,
      companyID: validation.data.companyID,
      type: validation.data.type,
      paginator,
    })
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreateFilterConfig(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: CreateFilterConfigRequest,
  ): Promise<FilterConfigResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateFilterConfigSchema.safeParse({
      ...request,
      companyID,
      userID: ctx.session.userID,
    })
    if (validation.error) throw new BadRequestException()

    return this.service.createFilterConfig(ctx, validation.data)
  }

  @Endpoint({
    path: '/:configID',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetFilterConfig(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('configID') configID: string,
  ): Promise<FilterConfigResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = GetFilterConfigSchema.safeParse({
      userID: ctx.session.userID,
      companyID,
      configID,
    })
    if (validation.error) throw new BadRequestException()

    return this.service.getFilterConfig(
      ctx,
      validation.data.userID,
      validation.data.companyID,
      validation.data.configID,
    )
  }

  @Endpoint({
    path: '/:configID',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateFilterConfig(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('configID') configID: string,
    @Body() request: UpdateFilterConfigRequest,
  ): Promise<FilterConfigResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = UpdateFilterConfigSchema.safeParse({
      ...request,
      userID: ctx.session.userID,
      companyID,
      configID,
    })
    if (validation.error) throw new BadRequestException()

    return this.service.updateFilterConfig(
      ctx,
      validation.data.userID,
      validation.data.companyID,
      validation.data.configID,
      {
        name: validation.data.name,
        parameters: validation.data.parameters,
      },
    )
  }

  @Endpoint({
    path: '/:configID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleDeleteFilterConfig(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('configID') configID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = DeleteFilterConfigSchema.safeParse({
      userID: ctx.session.userID,
      companyID,
      configID,
    })
    if (validation.error) throw new BadRequestException()

    return this.service.deleteFilterConfig(
      ctx,
      validation.data.userID,
      validation.data.companyID,
      validation.data.configID,
    )
  }
}
