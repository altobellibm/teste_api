import { z } from 'zod'

import { CreateCompanyChannelRequest } from '@shared/models'
import { pipe, upper } from '../utils'

export const CreateCompanyChannelSchema: z.ZodType<CreateCompanyChannelRequest> =
  z
    .object({
      nick: z
        .string()
        .min(1)
        .max(127)
        .transform((value: string): string => pipe<string>(value, [upper])),
      url: z
        .string()
        .min(1)
        .max(127)
        .transform((value: string): string => pipe<string>(value, [upper])),
    })
    .required()
