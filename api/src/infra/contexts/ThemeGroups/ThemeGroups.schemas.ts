import { z } from 'zod'

import { CreateThemeGroupRequest } from '@shared/models'
import { pipe, upper } from '../utils'

export const CreateThemeGroupSchema: z.ZodType<CreateThemeGroupRequest> = z
  .object({
    companyID: z.string().length(36),
    name: z
      .string()
      .min(1)
      .max(63)
      .transform((value: string): string => pipe<string>(value, [upper])),
    weight: z.number().positive().min(1).max(5).finite(),
  })
  .required()
