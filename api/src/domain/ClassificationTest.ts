import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export enum ClassificationTestStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  FINISHED = 'FINISHED',
  ERROR = 'ERROR',
}

export enum ClassificationTestDataSource {
  SOCIAL = 'social',
  PRESS = 'press',
}

export enum ClassificationTestStage {
  FAVORABILITY = 'FAVORABILITY',
  THEME = 'THEME',
  APPROACH = 'APPROACH',
  FORMAT = 'FORMAT',
  SPOKESPERSON = 'SPOKESPERSON',
  CITATION_IN_TITLE = 'CITATION_IN_TITLE',
  KEY_MESSAGE = 'KEY_MESSAGE',
}

export type ClassificationTest = {
  id: string
  companyInternalID: number
  status: ClassificationTestStatus
  dataSourceID: number
  startDate: Date
  endDate: Date
  stages: ClassificationTestStage[]
  errorMessage?: string
  resultFilePath?: string
  createdAt: Date
  completedAt?: Date
}

export interface ClassificationTestDAO {
  save(
    ctx: Context,
    test: BaseModel<ClassificationTest>,
  ): PromisedResult<ClassificationTest>
  fetchOne(ctx: Context, id: string): PromisedResult<ClassificationTest>
  fetchByCompanyInternalID(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<ClassificationTest[]>
  fetchTimeoutTests(
    ctx: Context,
    olderThan: Date,
  ): PromisedResult<ClassificationTest[]>
  updateStatus(
    ctx: Context,
    id: string,
    status: ClassificationTestStatus,
    errorMessage?: string,
    resultFilePath?: string,
  ): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<ClassificationTest>,
    paginator?: Paginator<ClassificationTest>,
  ): PromisedResult<Paginated<ClassificationTest>>
}
