import { z } from 'zod'

import { CreateCompanyClipperRequest } from '@shared/models'

export const CreateCompanyClipperSchema: z.ZodType<CreateCompanyClipperRequest> =
  z
    .object({
      acronym: z.string().min(1).max(127).optional().or(z.undefined()),
      apiKey: z.string().min(1).max(551).optional().or(z.undefined()),
      url: z.string().min(1).optional().or(z.undefined()),
      monitorAssociatedThemes: z.boolean(),
    })
    .required()

export const UpdateCompanyClipperSchema = z
  .object({
    acronym: z.string().min(1).max(127).optional(),
    apiKey: z.string().min(1).max(551).optional(),
    url: z.string().min(1).optional(),
    monitorAssociatedThemes: z.boolean().optional(),
  })
  .refine(
    (data) => {
      return Object.values(data).some((value) => value !== undefined)
    },
    {
      message: 'Pelo menos um campo deve ser fornecido para atualização',
      path: ['acronym', 'apiKey', 'url', 'monitorAssociatedThemes'],
    },
  )
