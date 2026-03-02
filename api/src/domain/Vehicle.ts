import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type Vehicle = {
  id: string
  name: string
}

export interface VehicleDAO {
  fetchMany(
    ctx: Context,
    filter: Filter<Vehicle>,
    paginator?: Paginator<Vehicle>,
  ): PromisedResult<Paginated<Vehicle>>
}
