import { Context, PromisedResult } from '@/domain'
import { emptyResult, Str } from '@/domain/shared'
import { UploadDAO, UploadStatus } from '@/domain/Upload'
import { ApplicationError } from '../shared'

export type UpdateSpreadsheetInput = {
  uploadID: string
  status: 'STARTED' | 'FINISHED' | 'ERRORED' | 'INVALID_TEMPLATE'
  metadata?: string
  occurredAt: Date
}

export class UpdateSpreadsheetUseCase {
  constructor(private readonly uploadDAO: UploadDAO) {}

  async execute(
    ctx: Context,
    input: UpdateSpreadsheetInput,
  ): PromisedResult<void> {
    const id = Str.from(input.uploadID)
    if (id.isBlank) return [new ApplicationError('id está vazio')]
    const status =
      input.status === 'STARTED' ? UploadStatus.STARTED
      : input.status === 'FINISHED' ? UploadStatus.FINISHED
      : input.status === 'INVALID_TEMPLATE' ? UploadStatus.INVALID_TEMPLATE
      : UploadStatus.ERRORED
    const [error] = await this.uploadDAO.update(ctx, id.val, {
      status,
      metadata: input.metadata,
      occurredAt: input.occurredAt,
    })
    if (error) return [error]
    return emptyResult
  }
}
