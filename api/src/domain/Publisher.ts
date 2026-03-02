import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type Publisher = {
  id: string
  internalID: number
  companyInternalID: number
  type: string
  weight: number
  minFollowers?: number
  maxFollowers?: number
  startDate: Date
  endDate?: Date
}

export interface PublisherDAO {
  save(ctx: Context, input: BaseModel<Publisher>): PromisedResult<void>
  wizard(ctx: Context, companyInternalID: number): PromisedResult<void>
  synchronize(ctx: Context, companyInternalID: number): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<Publisher>): PromisedResult<Publisher>
  fetchMany(
    ctx: Context,
    filter: Filter<Publisher>,
    paginator?: Paginator<Publisher>,
  ): PromisedResult<Paginated<Publisher>>
  update(ctx: Context, input: BaseModel<Publisher>): PromisedResult<void>
  delete(ctx: Context, filter: Filter<Publisher>): PromisedResult<void>
  toggle(
    ctx: Context,
    id: string,
    companyInternalID: number,
    isActive: boolean,
  ): PromisedResult<void>
}
