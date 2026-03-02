import { z } from 'zod'

import {
  CreateBrandRequest,
  CreateCompanyRequest,
  UpdateCompanyRequest,
} from '@shared/models'

import { FileSchema } from '../Files/Files.schema'
import { pipe, upper } from '../utils'

export const CreateCompanyBrandSchema: z.ZodType<
  Omit<CreateBrandRequest, 'companyID'>
> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    systemLogo: FileSchema,
    reportLogo: FileSchema,
  })
  .required()

export const CreateCompanySchema: z.ZodType<CreateCompanyRequest> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(255)
      .transform((value: string): string => pipe<string>(value, [upper])),
    systemLogo: FileSchema,
    reportLogo: FileSchema,
    brands: z.array(CreateCompanyBrandSchema).optional(),
    isGovernmental: z.boolean(),
    hasCompetitors: z.boolean().optional().or(z.undefined()),
    competitorID: z.string().length(36).or(z.undefined()),
    motherID: z.string().length(36).or(z.undefined()),
    keywords: z
      .string()
      .max(255)
      .optional()
      .transform((value: string): string => pipe<string>(value, [upper])),
    considerFavorability: z.boolean().optional().or(z.undefined()),
    programsAndInitiatives: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    advertisingCampaigns: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    slogans: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    nicknamesAndCommonNames: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    products: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
  })
  .required()

export const UpdateCompanySchema: z.ZodType<UpdateCompanyRequest> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(255)
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    systemLogo: FileSchema.optional(),
    reportLogo: FileSchema.optional(),
    isGovernmental: z.boolean().optional(),
    hasCompetitors: z.boolean().optional(),
    keywords: z
      .string()
      .min(1)
      .max(255)
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    considerFavorability: z.boolean().optional().or(z.undefined()),
    programsAndInitiatives: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    advertisingCampaigns: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    slogans: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    nicknamesAndCommonNames: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
    products: z
      .union([
        z.string().max(2000),
        z.array(z.string()).transform((arr) => arr.join(';')),
      ])
      .optional()
      .transform((value) => (value ? pipe(value, [upper]) : value)),
  })
  .refine(
    (data) => {
      return Object.values(data).some((value) => value !== undefined)
    },
    {
      message: 'Pelo menos um campo deve ser fornecido para atualização',
    },
  )
