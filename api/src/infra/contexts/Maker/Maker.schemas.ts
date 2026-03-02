import { z } from 'zod'
import { CreateMakerRequest } from '@shared/models'

export const CreateMakerSchema: z.ZodType<CreateMakerRequest> = z
  .object({
    companyID: z.string().uuid(),
    periodicity: z.array(z.string()),
    dataSourceID: z.array(z.number().int()),
    tierType: z.string().length(6),
    gender: z.string().length(1),
  })
  .required()
