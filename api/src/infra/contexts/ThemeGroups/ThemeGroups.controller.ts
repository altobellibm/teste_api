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
  CreateThemeGroupRequest,
  Paged,
  SearchResponse,
  ThemeGroupResponse,
  ToggleThemeGroupRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'

import { ThemeGroup } from '@/domain/ThemeGroup'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { CreateThemeGroupSchema } from './ThemeGroups.schemas'
import { ThemeGroupsService } from './ThemeGroups.service'

@Controller('theme-groups')
export class ThemeGroupsController {
  constructor(private readonly service: ThemeGroupsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateThemeGroupRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateThemeGroupSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.service.createThemeGroup(ctx, validation.data)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
    @Query('isActive') isActive: string = 'true',
  ): Promise<Paged<ThemeGroupResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<ThemeGroup> = getPaginator<ThemeGroup>(
      page,
      size,
      orderBy,
    )

    const showOnlyActive = isActive === 'true'
    return this.service.list(ctx, companyID, paginator, showOnlyActive)
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearch(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('name') name: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<ThemeGroup> = getPaginator<ThemeGroup>(
      page,
      size,
      orderBy,
    )
    return this.service.search(ctx, { companyID, name, paginator })
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleDelete(
    @Param('id') id: string,
    @RequestContext() ctx: Context,
  ): Promise<void> {
    return this.service.delete(ctx, id)
  }

  @Endpoint({
    path: '/:id/toggle',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleToggle(
    @Param('id') id: string,
    @Body() request: ToggleThemeGroupRequest,
    @RequestContext() ctx: Context,
  ): Promise<void> {
    return this.service.toggle(ctx, id, request.isActive)
  }
}
