import { DataSource } from './DataSource'
import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type Clipper = {
  id: string
  name: string
  dataSource: DataSource
  setupPath: string
}

export interface ClipperDAO {
  fetchMany(
    ctx: Context,
    filter: Filter<Clipper>,
    paginator?: Paginator<Clipper>,
  ): PromisedResult<Paginated<Clipper>>
  fetchOne(ctx: Context, filter: Filter<Clipper>): PromisedResult<Clipper>
}
