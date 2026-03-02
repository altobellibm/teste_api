import { z } from 'zod'

export const BatchDeleteSpreadsheetsSchema = z
  .object({
    uploadIds: z.array(z.string().uuid()).nonempty(),
  })
  .strict()
