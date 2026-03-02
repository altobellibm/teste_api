import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
} from '@/domain'

import { Blob } from './BlobContent'

export type CompanyCounts = {
  brands: number
  themeGroups: number
  themes: number
  channels: number
  spokespeople: number
  publishers: number
  clippers: number
  makers: number
  competitors: number
  prompts: number
  keyMessageCounts: number
}

export type Company = {
  id: string
  internalID: number
  name: string
  systemLogoID: string
  reportLogoID: string
  keywords: string
  isGovernmental: boolean
  hasCompetitors: boolean
  considerFavorability: boolean
  excludedFavorabilityDataSources: number[]
  /* Relationship */
  systemLogo?: Blob
  reportLogo?: Blob
  competitors?: CompanyCompetitor[]
  owner?: Company
}

export type CompanyCompetitor = {
  companyInternalID: number
  competitorInternalID: number

  company?: Company
  competitor?: Company
}

export interface CompanyDAO {
  save(ctx: Context, model: BaseModel<Company>): PromisedResult<Company>
  insertCompetitor(
    ctx: Context,
    input: BaseModel<Company>,
  ): PromisedResult<Company>
  fetchOne(ctx: Context, filter: Filter<Company>): PromisedResult<Company>
  fetchMany(
    ctx: Context,
    filter: Filter<Company>,
    paginator?: Paginator<Company>,
    motherInternalID?: number,
  ): PromisedResult<Paginated<Company>>
  fetchCompetitors(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<Company[]>
  fetchCounts(ctx: Context, id: string): PromisedResult<CompanyCounts>
  find(ctx: Context, id: string): Promise<Result<Company>>
  update(
    ctx: Context,
    id: string,
    input: Partial<Company>,
  ): PromisedResult<Company>
}

export interface CompanyCompetitorDAO {
  save(ctx: Context, input: CompanyCompetitor): PromisedResult<void>
}
