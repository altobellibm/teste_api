import { Controller, HttpStatus, Query } from '@nestjs/common'

import { SearchResponse } from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context, Paginator } from '@/domain'
import { Approach } from '@/domain/Approach'
import { getPaginator } from '@/infra/utils/requests'
import { ApproachesService } from './Approaches.service'

@Controller('approaches')
export class ApproachesController {
  constructor(private readonly approachesService: ApproachesService) {}

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchApproaches(
    @RequestContext() ctx: Context,
    @Query('name') name: string = '',
    @Query('page') page: number = 0,
    @Query('size') size: number = 10,
    @Query('orderBy') orderBy: string = 'name:ASC',
  ): Promise<SearchResponse[]> {
    const paginator: Paginator<Approach> = getPaginator<Approach>(
      page,
      size,
      orderBy,
    )
    return this.approachesService.searchApproaches(ctx, {
      name,
      paginator,
    })
  }
}
