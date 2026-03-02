import { Clipper } from './Clipper'
import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export type CompanyClipper = {
  id: string
  companyID: string
  clipperID: string
  acronym: string
  apiKey?: string
  url?: string
  brandMonitoringOnly: boolean

  clipper: Clipper
}

export type UpdateCompanyClipperInput = {
  companyID: string
  companyClipperID: string
  acronym?: string
  apiKey?: string
  url?: string
  brandMonitoringOnly?: boolean
}

export interface CompanyClipperDAO {
  save(ctx: Context, input: BaseModel<CompanyClipper>): PromisedResult<void>
  fetchOne(
    ctx: Context,
    filter: Filter<CompanyClipper>,
  ): PromisedResult<CompanyClipper>
  fetchMany(
    ctx: Context,
    filter: Filter<CompanyClipper>,
    paginator?: Paginator<CompanyClipper>,
  ): PromisedResult<Paginated<CompanyClipper>>
  update(ctx: Context, input: UpdateCompanyClipperInput): PromisedResult<void>
  delete(ctx: Context, filter: Filter<CompanyClipper>): PromisedResult<void>
}
