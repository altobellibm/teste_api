import { z } from 'zod'

import { UploadFileRequest } from '@shared/models'

export const FileSchema: z.ZodType<UploadFileRequest> = z
  .object({
    mime: z.string().min(5).max(127),
    content: z.string(),
  })
  .required()
