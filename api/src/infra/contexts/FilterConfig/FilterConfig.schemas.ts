import { z } from 'zod'
import { FilterConfigType } from '@/domain/FilterConfig'

export const ListFilterConfigsSchema = z.object({
  companyID: z.string().uuid('Company ID deve ser um UUID válido'),
  userID: z.string().uuid('User ID deve ser um UUID válido'),
  type: z.nativeEnum(FilterConfigType).optional(),
  page: z.coerce.number().min(0).default(0),
  size: z.coerce.number().min(1).max(100).default(10),
})

const FilterParametersSchema = z.record(z.any()).refine((params) => {
  if (typeof params !== 'object' || params === null) return false
  if (params.brand && !Array.isArray(params.brand)) return false
  if (params.polarity && !Array.isArray(params.polarity)) return false
  if (params.channel && !Array.isArray(params.channel)) return false
  if (params.role && !Array.isArray(params.role)) return false
  if (params.approach && !Array.isArray(params.approach)) return false
  if (params.grouptheme && !Array.isArray(params.grouptheme)) return false
  if (params.theme && !Array.isArray(params.theme)) return false
  if (params.publisher && !Array.isArray(params.publisher)) return false
  if (params.source && !Array.isArray(params.source)) return false
  if (params.spokesperson && !Array.isArray(params.spokesperson)) return false
  if (params.profiles && !Array.isArray(params.profiles)) return false
  if (params.profilesIN && !Array.isArray(params.profilesIN)) return false

  return true
}, 'Parâmetros devem ser um objeto válido com arrays corretos')

export const CreateFilterConfigSchema = z.object({
  companyID: z.string().uuid('Company ID deve ser um UUID válido'),
  userID: z.string().uuid('User ID deve ser um UUID válido'),
  name: z
    .string()
    .min(1, 'Nome é obrigatório')
    .max(255, 'Nome deve ter no máximo 255 caracteres')
    .transform((val) => val.trim()),
  type: z.nativeEnum(FilterConfigType, {
    errorMap: () => ({ message: 'Tipo deve ser MENTION ou DASHBOARD' }),
  }),
  parameters: FilterParametersSchema,
})

export const UpdateFilterConfigSchema = z
  .object({
    userID: z.string().uuid('User ID deve ser um UUID válido'),
    companyID: z.string().uuid('Company ID deve ser um UUID válido'),
    configID: z.string().uuid('Config ID deve ser um UUID válido'),
    name: z
      .string()
      .min(1, 'Nome não pode estar vazio')
      .max(255, 'Nome deve ter no máximo 255 caracteres')
      .transform((val) => val.trim())
      .optional(),
    parameters: FilterParametersSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.parameters !== undefined, {
    message: 'Pelo menos um campo deve ser atualizado',
    path: ['root'],
  })

export const DeleteFilterConfigSchema = z.object({
  userID: z.string().uuid('User ID deve ser um UUID válido'),
  companyID: z.string().uuid('Company ID deve ser um UUID válido'),
  configID: z.string().uuid('Config ID deve ser um UUID válido'),
})

export const GetFilterConfigSchema = z.object({
  userID: z.string().uuid('User ID deve ser um UUID válido'),
  companyID: z.string().uuid('Company ID deve ser um UUID válido'),
  configID: z.string().uuid('Config ID deve ser um UUID válido'),
})

export type ListFilterConfigsInput = z.infer<typeof ListFilterConfigsSchema>
export type CreateFilterConfigInput = z.infer<typeof CreateFilterConfigSchema>
export type UpdateFilterConfigInput = z.infer<typeof UpdateFilterConfigSchema>
export type DeleteFilterConfigInput = z.infer<typeof DeleteFilterConfigSchema>
export type GetFilterConfigInput = z.infer<typeof GetFilterConfigSchema>
