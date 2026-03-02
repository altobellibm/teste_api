import { ReportStatus } from '@shared/models'
import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export enum ReportType {
  DAILY = 'DAILY',
  MONTHLY = 'MONTHLY',
}

export enum ReportMonitoringType {
  PRESS = 'PRESS',
  NETWORK = 'NETWORK',
}

export enum ReportMonitoringTypeInt {
  PRESS = 2,
  NETWORK = 1,
}

export type Report = {
  id: string
  companyID: string
  name: string
  type: ReportType
  monitoringType: ReportMonitoringType
  status: ReportStatus
  startDate: Date
  filePath?: string
}

export interface ReportDAO {
  save(ctx: Context, report: BaseModel<Report>): PromisedResult<Report>
  fetchMany(
    ctx: Context,
    filter: Filter<Report>,
    paginator?: Paginator<Report>,
  ): PromisedResult<Paginated<Report>>
  fetchOne(ctx: Context, id: string): PromisedResult<Report>
  deleteMany(
    ctx: Context,
    companyId: string,
    reportIds: string[],
  ): PromisedResult<void>
  findManyByIds(ctx: Context, reportIds: string[]): PromisedResult<Report[]>
}
