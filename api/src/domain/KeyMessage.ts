import { FindableDAO } from './common'

import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared/'

import { Company } from './Company'
import { DataSource } from './DataSource'

export type KeyMessage = {
  companyInternalID: number
  message: string
  rules: string
  exclusionRules?: string
  messageOrder: number
  dataSourceID: number
  startDate: Date
  endDate?: Date | null
  isActive: boolean

  company: Company
  dataSource: DataSource
}

export type SearchKeyMessageInput = {
  companyID: number
  message?: string
  size: number
}

export interface KeyMessageDAO extends FindableDAO<KeyMessage> {
  save(ctx: Context, model: BaseModel<KeyMessage>): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<KeyMessage>): PromisedResult<KeyMessage>
  fetchMany(
    ctx: Context,
    filter: Filter<KeyMessage>,
    paginator?: Paginator<KeyMessage>,
  ): PromisedResult<Paginated<KeyMessage>>
  toggleActive(
    ctx: Context,
    companyID: number,
    message: string,
    dataSourceID: number,
    isActive: boolean,
  ): PromisedResult<void>
  update(ctx: Context, input: Partial<KeyMessage>): PromisedResult<KeyMessage>
}
