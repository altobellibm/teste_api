import { z } from 'zod'

import {
  CreateSpokespersonRequest,
  UpdateSpokespersonRequest,
} from '@shared/models'
import { pipe, upper } from '../utils'

export const CreateSpokesPersonSchema: z.ZodType<CreateSpokespersonRequest> = z
  .object({
    companyID: z.string().length(36),
    name: z
      .string()
      .min(1)
      .max(255)
      .transform((value: string): string => pipe<string>(value, [upper])),
    pj: z.boolean(),
    scoreCena: z.boolean(),
    variations: z.array(z.string().min(1).max(200)).optional(),
  })
  .required()

export const UpdateSpokesPersonSchema: z.ZodType<UpdateSpokespersonRequest> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(255)
      .transform((value: string): string => pipe<string>(value, [upper])),
    pj: z.boolean(),
    scoreCena: z.boolean(),
    variations: z.array(z.string().min(1).max(200)).optional(),
  })
  .partial()
