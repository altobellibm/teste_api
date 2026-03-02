import { z } from 'zod'

import { CreateChannelRequest, UpdateChannelRequest } from '@shared/models'

import { FileSchema } from '../Files/Files.schema'
import { pipe, upper } from '../utils'

export const CreateChannelSchema: z.ZodType<CreateChannelRequest> = z
  .object({
    companyID: z.string().length(36),
    name: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    mediaLink: z
      .string()
      .max(127)
      .transform((value: string): string => pipe<string>(value, [upper])),
    weight: z.number().finite().positive().min(1).max(5),
    vehicle: z
      .string()
      .min(1)
      .max(45)
      .transform((value: string): string => pipe<string>(value, [upper])),
    tier: z
      .string()
      .min(1)
      .max(45)
      .transform((value: string): string => pipe<string>(value, [upper])),
    price: z.number().finite().optional().or(z.undefined()),
    country: z
      .string()
      .min(1)
      .max(127)
      .transform(
        (value?: string): string | undefined =>
          value && pipe<string>(value, [upper]),
      )
      .optional()
      .or(z.undefined()),
    region: z
      .string()
      .min(1)
      .max(45)
      .transform(
        (value?: string): string | undefined =>
          value && pipe<string>(value, [upper]),
      )
      .optional()
      .or(z.undefined()),
    state: z
      .string()
      .min(1)
      .max(2)
      .transform(
        (value?: string): string | undefined =>
          value && pipe<string>(value, [upper]),
      )
      .optional()
      .or(z.undefined()),
    thumbnail: FileSchema,
    roundedLogo: FileSchema,
  })
  .required()

export const UpdateChannelSchema: z.ZodType<UpdateChannelRequest> = z.object({
  companyID: z.string().length(36),
  mediaLink: z
    .string()
    .max(127)
    .transform((value: string): string => pipe<string>(value, [upper]))
    .optional(),
  weight: z.number().finite().positive().min(1).max(5).optional(),
  vehicle: z
    .string()
    .min(1)
    .max(45)
    .transform((value: string): string => pipe<string>(value, [upper]))
    .optional(),
  tier: z
    .string()
    .min(1)
    .max(45)
    .transform((value: string): string => pipe<string>(value, [upper]))
    .optional(),
  price: z.number().finite().optional().or(z.undefined()),
  country: z
    .string()
    .transform((value: string) => value.trim() || undefined)
    .optional()
    .refine((val) => !val || val.length >= 1, {
      message: 'String must contain at least 1 character(s)',
    })
    .transform((value?: string) =>
      value ? pipe<string>(value, [upper]) : undefined,
    ),
  region: z
    .string()
    .transform((value: string) => value.trim() || undefined)
    .optional()
    .refine((val) => !val || val.length >= 1, {
      message: 'String must contain at least 1 character(s)',
    })
    .transform((value?: string) =>
      value ? pipe<string>(value, [upper]) : undefined,
    ),
  state: z
    .string()
    .transform((value: string) => value.trim() || undefined)
    .optional()
    .refine((val) => !val || val.length >= 1, {
      message: 'String must contain at least 1 character(s)',
    })
    .refine((val) => !val || val.length <= 2, {
      message: 'String must contain at most 2 character(s)',
    })
    .transform((value?: string) =>
      value ? pipe<string>(value, [upper]) : undefined,
    ),
  thumbnail: FileSchema.optional(),
  roundedLogo: FileSchema.optional(),
})
