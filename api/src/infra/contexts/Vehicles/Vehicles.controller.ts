import { Controller, HttpStatus, Query } from '@nestjs/common'

import { SearchResponse } from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { Context } from '@/domain'

import { VehiclesService } from './Vehicles.service'

@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly service: VehiclesService) {}

  @Endpoint({
    path: '/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearch(
    @RequestContext() ctx: Context,
    @Query('name') name?: string,
  ): Promise<SearchResponse[]> {
    return this.service.searchVehiclesByName(ctx, name)
  }
}
