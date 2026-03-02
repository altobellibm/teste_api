import { Context, Paginator } from '@/domain'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import {
  CompanyResponse,
  CreateCompanyRequest,
  Paged,
  UpdateCompanyRequest,
} from '@shared/models'

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import { Company } from '@/domain/Company'
import { UserRole } from '@/domain/User'
import { getPaginator } from '@/infra/utils/requests'
import { CreateCompanySchema, UpdateCompanySchema } from './Companies.schema'
import { CompaniesService } from './Companies.service'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'

@Controller('companies')
export class CompaniesController {
  constructor(private readonly service: CompaniesService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleFetchCompanies(
    @RequestContext() ctx: Context,
    @Query('page') page: string = '0',
    @Query('size') size: string = '10',
    @Query('orderBy') orderBy?: string,
    @Query('name') name?: string,
    @Query('motherID') motherID?: string,
    @Query('loadHealthCheck') loadHealthCheck?: string,
  ): Promise<Paged<CompanyResponse>> {
    const paginator: Paginator<Company> = getPaginator<Company>(
      page,
      size,
      orderBy,
    )
    return this.service.fetchAll(
      ctx,
      paginator,
      name,
      motherID,
      Boolean(loadHealthCheck),
    )
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() requestBody: CreateCompanyRequest,
  ): Promise<CompanyResponse> {
    const validation = CreateCompanySchema.safeParse(requestBody)
    if (validation.error) throw new BadRequestException()

    if (ctx.session.user.role === UserRole.Assessor) {
      if (!validation.data.motherID) throw new ForbiddenException()

      const [authError] = performDeepAuthorization(
        ctx,
        validation.data.motherID,
      )
      if (authError) throw new ForbiddenException()
    }

    return this.service.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleUpdateMention(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: UpdateCompanyRequest,
  ): Promise<CompanyResponse> {
    const validation = UpdateCompanySchema.safeParse(request)
    if (validation.error) throw new BadRequestException()
    return this.service.update(ctx, id, request)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetDetail(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
  ): Promise<CompanyResponse> {
    return this.service.fetchCompanyDetails(ctx, id)
  }
}
