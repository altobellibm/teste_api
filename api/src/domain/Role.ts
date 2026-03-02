import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type Role = {
  id: number
  name: string
  weight: number
  dataSourceID: number
}

export interface RoleDAO {
  update(ctx: Context, input: Partial<Role>): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<Role>,
    paginator: Paginator<Role>,
  ): PromisedResult<Paginated<Role>>
}
