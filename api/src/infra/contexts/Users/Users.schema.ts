import { CreateUserRequest, UserResponseRole } from '@shared/models'
import { z } from 'zod'
import { FileSchema } from '../Files/Files.schema'

export const CreateUserSchema: z.ZodType<CreateUserRequest> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => {
        const formatted = value
          .toLowerCase()
          .replace(/^\w/, (c) => c.toUpperCase())
        return formatted
      }),
    email: z.string().email(),
    role: z.nativeEnum(UserResponseRole),
    profilePic: FileSchema,
    regions: z
      .array(z.enum(['RJ', 'DF', 'SP']))
      .optional()
      .refine(
        (regions) => {
          if (regions) {
            return new Set(regions).size === regions.length // Verifica duplicatas
          }
          return true
        },
        {
          message: 'Regions não podem conter valores duplicados',
          path: ['regions'],
        },
      ),
  })
  .required()

export const UpdateUserSchema: z.ZodType<CreateUserRequest> = z
  .object({
    name: z
      .string()
      .min(1)
      .max(127)
      .transform((value: string): string => {
        const formatted = value
          .toLowerCase()
          .replace(/^\w/, (c) => c.toUpperCase())
        return formatted
      })
      .optional(),
    email: z.string().email().optional(),
    role: z.nativeEnum(UserResponseRole).optional(),
    regions: z
      .array(z.enum(['RJ', 'DF', 'SP']))
      .optional()
      .refine(
        (regions) => {
          if (regions) {
            return new Set(regions).size === regions.length // Verifica duplicatas
          }
          return true
        },
        {
          message: 'Regions não podem conter valores duplicados',
          path: ['regions'],
        },
      ),
    profilePic: z
      .object({
        name: z.string().min(1),
        mime: z.string(),
        content: z.string().url(),
      })
      .or(
        z.object({
          mime: z.string(),
          content: z.string().url(),
        }),
      )
      .optional(),
  })
  .required()
