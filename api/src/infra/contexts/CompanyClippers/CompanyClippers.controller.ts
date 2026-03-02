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
  CompanyClipperResponse,
  CreateCompanyClipperRequest,
  Paged,
  UpdateCompanyClipperRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { getPaginator } from '@/infra/utils/requests'

import { Context } from '@/domain'

import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import {
  CreateCompanyClipperSchema,
  UpdateCompanyClipperSchema,
} from './CompanyClippers.schemas'
import { CompanyClippersService } from './CompanyClippers.service'

@Controller('companies/:companyID/clippers')
export class CompanyClippersController {
  constructor(
    private readonly companyClippersService: CompanyClippersService,
  ) {}

  @Endpoint({
    path: '/:clipperID',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
  })
  async handleCreateCompanyClipper(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('clipperID') clipperID: string,
    @Body() request: CreateCompanyClipperRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreateCompanyClipperSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.companyClippersService.createCompanyClipper(
      ctx,
      companyID,
      clipperID,
      validation.data,
    )
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleListCompanyClippers(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'acronym:ASC',
  ): Promise<Paged<CompanyClipperResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator = getPaginator(page, size, orderBy)
    return this.companyClippersService.listCompanyClippers(
      ctx,
      companyID,
      paginator,
    )
  }

  @Endpoint({
    path: '/:companyClipperID',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateCompanyClipper(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('companyClipperID') companyClipperID: string,
    @Body() request: UpdateCompanyClipperRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = UpdateCompanyClipperSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.companyClippersService.updateCompanyClipper(
      ctx,
      companyID,
      companyClipperID,
      validation.data,
    )
  }

  @Endpoint({
    path: '/:companyClipperID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleDeleteCompanyClipper(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('companyClipperID') companyClipperID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.companyClippersService.deleteCompanyClipper(
      ctx,
      companyID,
      companyClipperID,
    )
  }
}
