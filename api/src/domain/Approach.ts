import { FindableDAO } from './common'

import {
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared/'

export type Approach = {
  internalID: number
  name: string
  weight: number
}

export interface ApproachDAO extends FindableDAO<Approach> {
  update(ctx: Context, input: Partial<Approach>): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<Approach>): PromisedResult<Approach>
  fetchMany(
    ctx: Context,
    filter: Filter<Approach>,
    paginator?: Paginator<Approach>,
  ): PromisedResult<Paginated<Approach>>
  fetchManyAsKeyValues(
    ctx: Context,
    name: string,
  ): PromisedResult<Paginated<Approach>>
}
