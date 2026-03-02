import { Context } from '@/domain'
import { UserRole } from '@/domain/User'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
} from '@nestjs/common'
import {
  CompanyUsersRequest,
  CompanyUsersResponse,
  Paged,
  SearchResponse,
} from '@shared/models'
import { CompanyUsersRequestSchema } from './CompanyUsers.schemas'
import { CompanyUsersService } from './CompanyUsers.service'

@Controller('staff')
export class CompanyUsersController {
  constructor(private readonly service: CompanyUsersService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleList(
    @RequestContext() ctx: Context,
  ): Promise<Paged<CompanyUsersResponse>> {
    return this.service.list(ctx)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CompanyUsersRequest,
  ): Promise<void> {
    const validation = CompanyUsersRequestSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    for (const companyID of validation.data.companyIDs) {
      const [authError] = performDeepAuthorization(ctx, companyID)
      if (authError) throw new ForbiddenException()
    }

    return this.service.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/:userID/:companyID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleDeleteStaff(
    @Param('userID') userID: string,
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
  ): Promise<void> {
    return this.service.delete(ctx, userID, companyID)
  }

  @Endpoint({
    path: '/companies',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleCompanyByStaff(
    @RequestContext() ctx: Context,
  ): Promise<SearchResponse[]> {
    return this.service.handleCompanyByStaff(ctx)
  }
}
