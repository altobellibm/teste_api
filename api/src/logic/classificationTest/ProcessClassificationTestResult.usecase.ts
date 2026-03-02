import { Context, PromisedResult } from '@/domain'
import {
  ClassificationTestDAO,
  ClassificationTestStatus,
} from '@/domain/ClassificationTest'
import { emptyResult } from '@/domain/shared'
import { ApplicationError } from '../shared'

export type ProcessClassificationTestResultInput = {
  testID: string
  status: ClassificationTestStatus
  errorMessage?: string
  resultFilePath?: string
}

export class ProcessClassificationTestResultUseCase {
  constructor(private readonly classificationTestDAO: ClassificationTestDAO) {}

  async execute(
    ctx: Context,
    input: ProcessClassificationTestResultInput,
  ): PromisedResult<void> {
    if (!input.testID) {
      return [new ApplicationError('testID é obrigatório')]
    }

    const [error] = await this.classificationTestDAO.updateStatus(
      ctx,
      input.testID,
      input.status,
      input.errorMessage,
      input.resultFilePath,
    )

    if (error) return [error]
    return emptyResult
  }
}
