import { Context, Filter, Paginated, Paginator, PromisedResult } from './shared'

export enum FilterConfigType {
  MENTION = 'MENTION',
  DASHBOARD = 'DASHBOARD',
}

export type FilterConfigParameters = {
  datefrom?: string
  dateto?: string
  brand?: string[]
  polarity?: string[]
  channel?: number[]
  role?: number[]
  approach?: number[]
  grouptheme?: number[]
  theme?: number[]
  publisher?: number[]
  source?: number[]
  hourfrom?: string
  hourto?: string
  content?: string
  engagementType?: string
  engagementMin?: number
  engagementMax?: number
  spokesperson?: number[]
  profiles?: string[]
  hasChanges?: boolean
  diaInfIN?: string
  mesInfIN?: string
  anoInfIN?: string
  diaSupIN?: string
  mesSupIN?: string
  anoSupIN?: string
  idPolaridadeIN?: string
  idMarcaIN?: string
  idCanalIN?: string
  idPapelIN?: string
  idAbordagemIN?: string
  grupoTemaIN?: string
  idTemaIN?: string
  idPublicadorIN?: string
  idDataSourceIN?: string
  idConstraintIN?: string
  horahinfin?: string
  horahsupin?: string
  profilesIN?: string[]
  k?: string
  [key: string]: any
}

export type FilterConfig = {
  id: string
  userID: string
  companyID: string
  name: string
  type: FilterConfigType
  created: Date
  updated: Date
  parameters: FilterConfigParameters
}

export interface FilterConfigDAO {
  save(ctx: Context, filterConfig: FilterConfig): PromisedResult<FilterConfig>
  upsert(
    ctx: Context,
    userID: string,
    companyID: string,
    name: string,
    type: FilterConfigType,
    filterConfig: FilterConfig,
  ): PromisedResult<FilterConfig>
  fetchMany(
    ctx: Context,
    filter: Filter<FilterConfig>,
    paginator?: Paginator<FilterConfig>,
  ): PromisedResult<Paginated<FilterConfig>>
  fetchOne(
    ctx: Context,
    filter: Filter<FilterConfig>,
  ): PromisedResult<FilterConfig>
  update(
    ctx: Context,
    id: string,
    updates: Partial<FilterConfig>,
  ): PromisedResult<FilterConfig>
  delete(ctx: Context, id: string): PromisedResult<void>
}
