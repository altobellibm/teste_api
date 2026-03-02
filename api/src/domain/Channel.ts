import { DeletableDAO, FindableDAO, SalvableDAO, SearchableDAO } from './common'

import { Blob } from './BlobContent'
import { Filter } from './shared/'
import { BaseModel, Paginated } from './shared/Base'
import { Context } from './shared/Context'
import { Paginator } from './shared/Paginator'
import { PromisedResult } from './shared/Result'

export type Channel = {
  id: string
  internalID: number
  companyInternalID: number
  name: string
  mediaLink: string
  weight: number
  vehicle: string
  tier?: string
  tierWeight?: number
  price?: number
  country?: string
  region?: string
  state?: string
  thumbnailID: string
  roundedLogoID: string
  startDate: Date
  endDate?: Date

  thumbnail: Blob
  roundedLogo: Blob
}

export type CompanyChannel = {
  channelInternalID: number
  companyInternalID: number
  id: string
  nick: string
  url: string
}

export interface ChannelDAO
  extends FindableDAO<Channel>,
    SearchableDAO<Channel>,
    DeletableDAO {
  save(ctx: Context, input: BaseModel<Channel>): PromisedResult<void>
  wizard(ctx: Context, companyInternalID: number): PromisedResult<void>
  synchronize(ctx: Context, companyInternalID: number): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<Channel>): PromisedResult<Channel>
  fetchMany(
    ctx: Context,
    filter: Filter<Channel>,
    paginator?: Paginator<Channel>,
  ): PromisedResult<Paginated<Channel>>
  fetchManyAsKeyValues(
    ctx: Context,
    companyInternalID: number,
    name: string,
  ): PromisedResult<Paginated<Channel>>
  update(ctx: Context, input: Partial<Channel>): PromisedResult<Channel>
  updateWeightByName(
    ctx: Context,
    input: Partial<Channel>,
  ): PromisedResult<void>
  updateTierWeightByTier(
    ctx: Context,
    input: Partial<Channel>,
  ): PromisedResult<void>
  toggle(
    ctx: Context,
    id: string,
    companyInternalID: number,
    isActive: boolean,
  ): PromisedResult<void>
}

export interface CompanyChannelDAO
  extends SalvableDAO<CompanyChannel>,
    FindableDAO<CompanyChannel>,
    DeletableDAO {
  fetchMany(
    ctx: Context,
    filters: Partial<CompanyChannel>,
    paginator?: Paginator<CompanyChannel>,
  ): PromisedResult<Paginated<CompanyChannel>>
}
