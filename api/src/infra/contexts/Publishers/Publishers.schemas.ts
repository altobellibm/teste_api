import { z } from 'zod'

import { CreatePublisherRequest, UpdatePublisherRequest } from '@shared/models'
import { pipe, upper } from '../utils'

export const CreatePublisherSchema: z.ZodType<CreatePublisherRequest> = z
  .object({
    name: z
      .string()
      .min(2)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    weight: z.number().nonnegative(),
    minFollowers: z.number().nonnegative().optional().or(z.undefined()),
    maxFollowers: z.number().nonnegative().optional().or(z.undefined()),
  })
  .required()

export const UpdatePublisherSchema: z.ZodType<UpdatePublisherRequest> = z
  .object({
    weight: z.number().nonnegative().optional(),
    minFollowers: z.number().nonnegative().optional().or(z.undefined()),
    maxFollowers: z.number().nonnegative().optional().or(z.undefined()),
  })
  .partial()
