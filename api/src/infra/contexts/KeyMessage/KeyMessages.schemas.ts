import { z } from 'zod'

import {
  CreateKeyMessageRequest,
  UpdateKeyMessageRulesRequest,
  ToggleKeyMessageActiveRequest,
} from '@shared/models'

import { pipe, upper } from '../utils'

export const CreateKeyMessageSchema: z.ZodType<CreateKeyMessageRequest> =
  z.object({
    companyID: z.string().length(36),
    message: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    premises: z.string().min(1),
    exclusionPremisses: z.string().optional(),
    dataSourceID: z.number().int().optional(),
  })

export const UpdateKeyMessageRulesSchema: z.ZodType<UpdateKeyMessageRulesRequest> =
  z.object({
    premises: z.string().min(1),
    exclusionPremisses: z.string().optional(),
    dataSourceIDs: z.array(z.number().int()).min(1),
  })

export const ToggleKeyMessageActiveSchema: z.ZodType<ToggleKeyMessageActiveRequest> =
  z
    .object({
      isActive: z.boolean(),
      dataSourceID: z.number().int(),
    })
    .required()
