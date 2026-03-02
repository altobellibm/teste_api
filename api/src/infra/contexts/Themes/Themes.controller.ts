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
  CreateThemeRequest,
  Paged,
  SearchResponse,
  ThemeResponse,
  UpdateThemeRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'

import { Theme } from '@/domain/Theme'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { CreateThemeSchema, UpdateThemeSchema } from './Themes.schema'
import { ThemesService } from './Themes.service'

@Controller('themes')
export class ThemesController {
  constructor(private readonly themesService: ThemesService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateThemeRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateThemeSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.themesService.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('brands') brandIDs?: string,
    @Query('themeGroups') themeGroups?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
  ): Promise<Paged<ThemeResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Theme> = getPaginator(page, size)
    const parsedBrandIDs = brandIDs?.split(',').filter(Boolean) ?? []

    const parsedThemeGroupIDs =
      themeGroups
        ?.split(',')
        .map((item) => Number(item))
        .filter((item) => item !== 0) ?? []

    const parsedIsActive =
      isActive === 'true' ? true
      : isActive === 'false' ? false
      : undefined

    return this.themesService.list(
      ctx,
      paginator,
      companyID,
      parsedBrandIDs,
      parsedThemeGroupIDs,
      parsedIsActive,
    )
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchThemes(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('name') name: string = '',
    @Query('marca') brandIDs: string = '',
    @Query('grupoTematico') themeGroupInternalIDs: string = '',
    @Query('fathersOnly') fathersOnly: boolean = false,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'value:ASC',
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Theme> = getPaginator(page, size, orderBy)

    const parsedBrandIDs = brandIDs.split(',').filter(Boolean)
    const themeGroupIDs = themeGroupInternalIDs
      .split(',')
      .map(Number)
      .filter(Boolean)

    return this.themesService.searchThemes(ctx, {
      companyID,
      name,
      brandIDs: parsedBrandIDs,
      themeGroupInternalIDs: themeGroupIDs,
      fathersOnly,
      paginator,
    })
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateCompanyClipper(
    @RequestContext() ctx: Context,
    @Param('id') themeID: string,
    @Body() request: UpdateThemeRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID ?? '')
    if (authError) throw new ForbiddenException()

    const validation = UpdateThemeSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.themesService.updateTheme(ctx, themeID, validation.data)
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
    return this.themesService.delete(ctx, id)
  }
}
