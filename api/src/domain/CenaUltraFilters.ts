import { FindableDAO } from './common'
import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type CenaUltraFilters = {
  channel: string
  minLikes: number
  minComments: number
  minShares: number
}

export interface CenaUltraFiltersDAO extends FindableDAO<CenaUltraFilters> {
  save(ctx: Context, model: CenaUltraFilters): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<CenaUltraFilters>,
    paginator: Paginator<CenaUltraFilters>,
  ): PromisedResult<Paginated<CenaUltraFilters>>
}
