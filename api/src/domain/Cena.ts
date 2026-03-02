import { FindableDAO } from './common'
import { Company } from './Company'
import { DataSource } from './DataSource'
import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type Cena = {
  companyID?: number
  dataSourceID?: number
  weightInteractions?: number
  likePointsP95?: number
  likePointsP95ToP99?: number
  likePointsGteP99?: number
  commentSharePointsP95?: number
  commentSharePointsP95ToP99?: number
  commentSharePointsGteP99?: number
  approachWeight?: number
  vehicleWeight?: number
  complementaryVariablesWeight?: number
  keyMessageWeight?: number
  extraPointP95?: number
  formatWeight?: number
  tierWeight?: number
  spokespersonWeight?: number
  titleMentionWeight?: number
  ultraPerformanceWeight?: number

  company?: Company | null | undefined
  dataSource?: DataSource | null | undefined
}

export interface CenaDAO extends FindableDAO<Cena> {
  save(ctx: Context, model: BaseModel<Cena>): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<Cena>,
    paginator: Paginator<Cena>,
  ): PromisedResult<Paginated<Cena>>
}
