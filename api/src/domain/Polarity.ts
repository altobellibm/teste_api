import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export type Polarity = {
  id: number
  value: string
  weight: number
}

export interface PolarityDAO {
  update(ctx: Context, input: Partial<Polarity>): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<Polarity>,
    paginator: Paginator<Polarity>,
  ): PromisedResult<Paginated<Polarity>>
}
