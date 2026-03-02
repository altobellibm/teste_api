import { DeletableDAO, FindableDAO, SearchableDAO } from './common'
import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared/'

export type ThemeGroup = {
  id: string
  name: string
  weight?: number
  internalID: number
  companyInternalID: number
  startDate: Date
  endDate?: Date
}

export interface ThemeGroupDAO
  extends FindableDAO<ThemeGroup>,
    SearchableDAO<ThemeGroup>,
    DeletableDAO {
  save(ctx: Context, model: BaseModel<ThemeGroup>): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<ThemeGroup>): PromisedResult<ThemeGroup>
  fetchMany(
    ctx: Context,
    filter: Filter<ThemeGroup>,
    paginator?: Paginator<ThemeGroup>,
  ): PromisedResult<Paginated<ThemeGroup>>
  toggle(ctx: Context, id: string, isActive: boolean): PromisedResult<void>
}
