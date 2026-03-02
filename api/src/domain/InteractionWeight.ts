import { FindableDAO } from './common'
import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type InteractionWeight = {
  network: string
  interaction: string
  weight: number
}

export interface InteractionWeightDAO extends FindableDAO<InteractionWeight> {
  update(
    ctx: Context,
    input: BaseModel<InteractionWeight>,
  ): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<InteractionWeight>,
    paginator: Paginator<InteractionWeight>,
  ): PromisedResult<Paginated<InteractionWeight>>
}
