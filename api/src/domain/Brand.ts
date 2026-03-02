import { FindableDAO } from './common'

import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared/'

import { Blob } from './BlobContent'
import { Company } from './Company'

export type Brand = {
  id: string
  name: string
  internalID: number
  companyInternalID: number
  systemLogoID: string
  reportLogoID: string

  company?: Company
  systemLogo?: Blob
  reportLogo?: Blob
}

export type SearchBrandInput = {
  companyInternalID: number
  size: number
  name: string
}

export interface BrandDAO extends FindableDAO<Brand> {
  save(ctx: Context, model: BaseModel<Brand>): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<Brand>): PromisedResult<Brand>
  fetchMany(
    ctx: Context,
    filter: Filter<Brand>,
    paginator?: Paginator<Brand>,
  ): PromisedResult<Paginated<Brand>>
  delete(ctx: Context, id: string): PromisedResult<void>
  update(ctx: Context, input: Partial<Brand>): PromisedResult<Brand>
}
