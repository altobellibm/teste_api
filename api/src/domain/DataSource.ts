import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type DataSource = {
  id: number
  name: string
  weight?: number
}

export interface DataSourceDAO {
  fetchOne(ctx: Context, id: number): PromisedResult<DataSource>
  fetchMany(
    ctx: Context,
    filter: Filter<DataSource>,
    paginator?: Paginator<DataSource>,
  ): PromisedResult<Paginated<DataSource>>
}
