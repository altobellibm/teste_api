import { z } from 'zod'

import { CreateBrandRequest, UpdateBrandRequest } from '@shared/models'

import { FileSchema } from '../Files/Files.schema'
import { pipe, upper } from '../utils'

export const CreateBrandSchema: z.ZodType<CreateBrandRequest> = z
  .object({
    companyID: z.string().length(36),
    name: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    systemLogo: FileSchema,
    reportLogo: FileSchema,
  })
  .required()

export const UpdateBrandSchema: z.ZodType<UpdateBrandRequest> = z
  .object({
    companyID: z.string().length(36),
    name: z
      .string()
      .min(1)
      .max(127)
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    systemLogo: FileSchema.optional(),
    reportLogo: FileSchema.optional(),
  })
  .refine(
    (data) => {
      return Object.keys(data).some(
        (key) =>
          key !== 'companyID' && data[key as keyof typeof data] !== undefined,
      )
    },
    {
      message: 'Pelo menos um campo deve ser fornecido para atualização',
    },
  )
