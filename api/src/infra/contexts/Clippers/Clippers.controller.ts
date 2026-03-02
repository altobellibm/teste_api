import { Controller, HttpStatus, Query } from '@nestjs/common'
import { ClipperTemplate, SearchResponse } from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { getPaginator } from '@/infra/utils/requests'

import { Context } from '@/domain'

import { Str } from '@/domain/shared'
import { ClippersService } from './Clippers.service'

@Controller('clippers')
export class ClippersController {
  constructor(private readonly clippersService: ClippersService) {}

  @Endpoint({
    path: '/template',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetTemplateLink(
    @RequestContext() ctx: Context,
  ): Promise<ClipperTemplate> {
    return await this.clippersService.getTemplateLink(ctx)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchCompanyClippers(
    @RequestContext() ctx: Context,
    @Query('name') name: string,
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
  ): Promise<SearchResponse[]> {
    const paginator = getPaginator(page, size, orderBy)
    return this.clippersService.listClippers(
      ctx,
      paginator,
      Str.from(name).value,
    )
  }
}
