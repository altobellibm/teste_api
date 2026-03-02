import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common'

import { SearchResponse } from '@shared/models'

import { InjectionKeys } from '@/infra/modules'

import { Context, Filter } from '@/domain'
import { Vehicle, VehicleDAO } from '@/domain/Vehicle'
import { Logger } from '@/domain/shared/Logger'

@Injectable()
export class VehiclesService {
  constructor(
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.VehicleDAO)
    private readonly vehicleDAO: VehicleDAO,
  ) {}

  async searchVehiclesByName(
    ctx: Context,
    name?: string,
  ): Promise<SearchResponse[]> {
    const filter: Filter<Vehicle> = {}

    if (name) {
      filter.name = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedVehicles] = await this.vehicleDAO.fetchMany(
      ctx,
      filter,
      {
        limit: 10000,
        offset: 0,
        order: {
          name: 'ASC',
        },
      },
    )
    if (error) {
      this.logger.error(ctx, 'failed to search vehicles')
      throw new InternalServerErrorException(
        'erro desconhecido ao listar os veículos',
      )
    }

    const [, vehicles] = paginatedVehicles
    const response = vehicles.map(
      (vehicle: Vehicle): SearchResponse => ({
        text: vehicle.name,
        value: vehicle.id,
      }),
    )
    return response
  }
}
