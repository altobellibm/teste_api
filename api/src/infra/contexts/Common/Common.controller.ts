import { Controller, HttpStatus, Query } from '@nestjs/common'

import {
  DataSourceResponse,
  Paged,
  SearchResponse,
  UserData,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { getPaginator } from '@/infra/utils/requests'

import { Context, Paginator } from '@/domain'
import { Role } from '@/domain/Role'

import { UserRole } from '@/domain/User'
import { CommonService } from './Common.service'

@Controller('common')
export class CommonController {
  constructor(private readonly commonService: CommonService) {}

  @Endpoint({
    path: '/roles',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchRoles(
    @RequestContext() ctx: Context,
    @Query('name') name: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
  ): Promise<SearchResponse[]> {
    const paginator: Paginator<Role> = getPaginator<Role>(page, size, orderBy)
    return this.commonService.searchRoles(ctx, {
      name,
      paginator,
    })
  }

  @Endpoint({
    path: '/datasources',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleListAllDataSources(
    @RequestContext() ctx: Context,
  ): Promise<Paged<DataSourceResponse>> {
    return this.commonService.listAllDataSources(ctx)
  }

  @Endpoint({
    path: '/users',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleFetchUsers(@RequestContext() ctx: Context): Promise<UserData[]> {
    return this.commonService.listAllUsers(ctx)
  }
}
