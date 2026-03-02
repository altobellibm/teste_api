import { UploadStatus } from '@/domain/Upload'
import { UploadStatus as ApiUploadStatus } from '@shared/models'

export const UploadStatusFromModel: { [key: string]: ApiUploadStatus } =
  Object.fromEntries(
    new Map<UploadStatus, ApiUploadStatus>([
      [UploadStatus.UPLOADED, ApiUploadStatus.UPLOADED],
      [UploadStatus.STARTED, ApiUploadStatus.STARTED],
      [UploadStatus.FINISHED, ApiUploadStatus.FINISHED],
      [UploadStatus.ERRORED, ApiUploadStatus.ERRORED],
      [
        UploadStatus.FINISHED_WITH_WARNINGS,
        ApiUploadStatus.FINISHED_WITH_WARNINGS,
      ],
      [UploadStatus.INVALID_TEMPLATE, ApiUploadStatus.INVALID_TEMPLATE],
    ]).entries(),
  )
