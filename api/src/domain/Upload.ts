import {
  BaseModel,
  Context,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'

import { Company } from './Company'
import { Log } from './Log'

export enum UploadStatus {
  UPLOADED = 'UPLOADED',
  STARTED = 'STARTED',
  FINISHED = 'FINISHED',
  ERRORED = 'ERRORED',
  FINISHED_WITH_WARNINGS = 'FINISHED WITH WARNINGS',
  INVALID_TEMPLATE = 'INVALID_TEMPLATE',
}

export type PostgreSQLInterval = {
  years?: number
  months?: number
  days?: number
  hours?: number
  minutes?: number
  seconds?: number
}

export type Upload = {
  id: string
  companyID: string
  container: string
  fileName: string
  originalFileName: string
  clipperName: string
  mime: string
  size: number
  status: UploadStatus
  metadata?: string
  createdAt: Date
  updatedAt?: Date
  taskId?: string
  executionTime?: PostgreSQLInterval
  company?: Company
  logs?: Log[]
}

export type UpdateUploadInput = {
  status: UploadStatus
  metadata?: string
  occurredAt: Date
}

export interface UploadDAO {
  save(ctx: Context, model: BaseModel<Upload>): PromisedResult<Upload>
  update(
    ctx: Context,
    id: string,
    input: UpdateUploadInput,
  ): PromisedResult<void>
  fetchOne(ctx: Context, id: string): PromisedResult<Upload>
  fetchMany(
    ctx: Context,
    filter: Partial<Upload>,
    paginator?: Paginator<Upload>,
  ): PromisedResult<Paginated<Upload>>
  deleteMany(
    ctx: Context,
    companyId: string,
    uploadIds: string[],
  ): PromisedResult<void>
}
