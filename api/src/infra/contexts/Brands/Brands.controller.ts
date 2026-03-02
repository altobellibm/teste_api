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
  BrandResponse,
  CreateBrandRequest,
  Paged,
  SearchResponse,
  UpdateBrandRequest,
} from '@shared/models'

import {
  Endpoint,
  GetPaginator,
  HttpMethod,
  RequestContext,
} from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'

import { Brand } from '@/domain/Brand'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { CreateBrandSchema, UpdateBrandSchema } from './Brands.schemas'
import { BrandsService } from './Brands.service'

@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateBrandRequest,
  ): Promise<BrandResponse> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateBrandSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.brandsService.createBrand(ctx, validation.data)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateMention(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: UpdateBrandRequest,
  ): Promise<BrandResponse> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = UpdateBrandSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()
    return this.brandsService.update(ctx, id, request)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleList(
    @Query('company') companyID: string,
    @RequestContext() ctx: Context,
    @GetPaginator() paginator: Paginator<Brand>,
  ): Promise<Paged<BrandResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.brandsService.list(ctx, companyID, paginator)
  }

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchBrands(
    @RequestContext() ctx: Context,
    @Query('company') companyID: string,
    @Query('name') name: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
    @Query('includeCompetitors') includeCompetitors: string = 'false',
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Brand> = getPaginator<Brand>(page, size, orderBy)
    return this.brandsService.searchBrands(ctx, {
      companyID,
      name,
      paginator,
      includeCompetitors: includeCompetitors === 'true',
    })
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
    return this.brandsService.delete(ctx, id)
  }
}
