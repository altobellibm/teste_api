import { BaseModel, Context, PromisedResult } from './shared'

export enum MakerStatus {
  OK = 'ok',
  PROCESSING = 'progress',
  ERROR = 'failed',
}

export type CompanyMaker = {
  companyID: string
  companyInternalID: number
  collectionID?: string
  tier: string
  hasMonthlyMonitoring: boolean
  hasDailyMonitoring: boolean
  hasPressSource: boolean
  hasNetworkSource: boolean
  requestAt: string
}

export interface CompanyMakerDAO {
  create(ctx: Context, report: BaseModel<CompanyMaker>): PromisedResult<void>
  delete(ctx: Context, id: string): PromisedResult<void>
  fetchOne(ctx: Context, id: string): PromisedResult<CompanyMaker>
  shouldEnableCompany(
    ctx: Context,
    companyId: string,
  ): PromisedResult<MakerStatus>
  fetchMany(ctx: Context, companyID: string): PromisedResult<any[]>
}
