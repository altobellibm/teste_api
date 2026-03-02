import { z } from 'zod'

import { CreateThemeRequest } from '@shared/models'
import { pipe, upper } from '../utils'

export const CreateThemeSchema: z.ZodType<CreateThemeRequest> = z
  .object({
    companyID: z.string().length(36),
    value: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    brandIDs: z
      .array(z.string().uuid())
      .min(1, 'Pelo menos uma marca deve ser selecionada'),
    themeGroupInternalID: z.number(),
    terms: z.string().optional(),
    isStrictDeterministic: z.boolean().optional(),
    detectionPremises: z.string().optional(),
    nonDetectionPremises: z.string().optional(),
  })
  .required({
    companyID: true,
    value: true,
    brandIDs: true,
    themeGroupInternalID: true,
  })

export const UpdateThemeSchema = z
  .object({
    value: z.string().min(1).max(127).optional(),
    brandIDs: z.array(z.string().uuid()).optional(),
    themeGroupInternalID: z.number().optional(),
    isActive: z.boolean().optional(),
    terms: z.string().optional(),
    isStrictDeterministic: z.boolean().optional(),
    detectionPremises: z.string().optional(),
    nonDetectionPremises: z.string().optional(),
  })
  .refine(
    (data) => {
      return Object.values(data).some((value) => value !== undefined)
    },
    {
      message: 'Pelo menos um campo deve ser fornecido para atualização',
      path: [
        'value',
        'brandIDs',
        'themeGroupInternalID',
        'isActive',
        'terms',
        'isStrictDeterministic',
        'detectionPremises',
        'nonDetectionPremises',
      ],
    },
  )
