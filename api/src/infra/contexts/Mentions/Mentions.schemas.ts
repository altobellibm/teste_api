import { z } from 'zod'

import { MENTION_ORDER_CONFIG } from '@/domain/Mentions'
import { PolarityValue, UpdateMentionRequest } from '@shared/models'

const mentionOrderByOptions = MENTION_ORDER_CONFIG.validFields.flatMap(
  (field) => [`${String(field)}:ASC`, `${String(field)}:DESC`],
)

const createPreprocessedArraySchema = (itemSchema: z.ZodTypeAny) =>
  z.preprocess((input) => {
    if (Array.isArray(input)) return input
    if (typeof input !== 'string') return input
    return input.split(',').map((item) => item.trim())
  }, z.array(itemSchema).nonempty().optional())

const ListMentionsSchema = z
  .object({
    companyID: z.string().uuid(),
    startDate: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/),
    endDate: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/),
    brandIDs: z.preprocess((input) => {
      if (Array.isArray(input)) return input
      if (typeof input !== 'string') return input
      return input.split(',').map((id) => id.trim())
    }, z.array(z.coerce.string()).nonempty()),
    startTime: z.string().optional(),
    endTime: z.string().optional(),

    polarities: createPreprocessedArraySchema(
      z.enum(
        Object.values(PolarityValue) as [PolarityValue, ...PolarityValue[]],
      ),
    ),
    channelInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    roleInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    themeGroupInternalIDs: z.preprocess((input) => {
      if (Array.isArray(input)) return input
      if (typeof input !== 'string') return input
      return input.split(',').map((id) => id.trim())
    }, z.array(z.coerce.number().positive()).optional()),
    themeInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    publisherInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    sourceInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    approachInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    spokespersonInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    profileNames: createPreprocessedArraySchema(z.string()),
    excludedPolarities: createPreprocessedArraySchema(
      z.enum(
        Object.values(PolarityValue) as [PolarityValue, ...PolarityValue[]],
      ),
    ),
    excludedChannelInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedRoleInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedThemeGroupInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedThemeInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedPublisherInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedSourceInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedApproachInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedSpokespersonInternalIDs: createPreprocessedArraySchema(
      z.coerce.number().positive(),
    ),
    excludedProfileNames: createPreprocessedArraySchema(z.string()),

    content: z.string().optional(),
    page: z.coerce.number().min(0).default(0),
    size: z.coerce.number().min(1).default(10),
    orderBy: z
      .enum(mentionOrderByOptions as [string, ...string[]])
      .default('date:DESC'),
    engagementType: z
      .enum([
        'likes',
        'comments',
        'shares',
        'views',
        'reactions',
        'totalInteractions',
        'followers',
      ])
      .optional(),
    engagementMin: z.coerce.number().min(0).optional(),
    engagementMax: z.coerce.number().min(0).optional(),
    hasChanges: z.boolean().optional(),
    hasContentIssues: z.boolean().optional(),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate.split('/').reverse().join('-'))
      const end = new Date(data.endDate.split('/').reverse().join('-'))
      return start <= end
    },
    {
      message: 'A data final deve ser maior ou igual a data inicial',
      path: ['endDate'],
    },
  )
  .refine(
    (data) => {
      if (
        data.engagementMin !== undefined &&
        data.engagementMax !== undefined
      ) {
        return data.engagementMin <= data.engagementMax
      }
      return true
    },
    {
      message:
        'O valor mínimo de engajamento deve ser menor ou igual ao máximo',
      path: ['engagementMin'],
    },
  )
  .refine(
    (data) => {
      const hasEngagementValues =
        data.engagementMin !== undefined || data.engagementMax !== undefined
      if (hasEngagementValues && !data.engagementType) {
        return false
      }
      return true
    },
    {
      message:
        'Tipo de engajamento é obrigatório quando valores mínimo ou máximo são definidos',
      path: ['engagementType'],
    },
  )

export type ListMentionsInput = z.infer<typeof ListMentionsSchema>
export { ListMentionsSchema }

export const UpdateMentionSchema: z.ZodType<UpdateMentionRequest> = z
  .object({
    brandID: z.string().uuid().optional(),
    polarityInternalID: z.number().positive().finite().optional(),
    roleInternalID: z.number().positive().finite().optional(),
    approachInternalID: z.number().positive().finite().optional(),
    themeUpdates: z
      .array(
        z.object({
          oldThemeInternalID: z.number().positive().finite(),
          newThemeInternalID: z.number().positive().finite(),
        }),
      )
      .optional(),
    themeAdditions: z
      .array(
        z.object({
          themeGroupInternalID: z.number().positive().finite(),
          themeInternalID: z.number().positive().finite(),
        }),
      )
      .optional(),
    themeDeletions: z
      .array(
        z.object({
          themeInternalID: z.number().positive().finite(),
        }),
      )
      .optional(),
    keyMessageReplacements: z
      .array(
        z.object({
          messageOrder: z.number().positive().finite(),
        }),
      )
      .optional(),
  })
  .strict()
  .refine(
    (data) => {
      return Boolean(
        data.polarityInternalID ||
          data.roleInternalID ||
          data.approachInternalID ||
          data.themeUpdates?.length ||
          data.themeAdditions?.length ||
          data.themeDeletions?.length ||
          data.keyMessageReplacements?.length,
      )
    },
    {
      message: 'Pelo menos um campo deve ser atualizado',
      path: ['root'],
    },
  )
  .refine(
    (data) => {
      const hasThemeOperations = Boolean(
        data.themeUpdates?.length ||
          data.themeAdditions?.length ||
          data.themeDeletions?.length,
      )
      if (hasThemeOperations && !data.brandID) {
        return false
      }
      return true
    },
    {
      message: 'brandID é obrigatório quando há operações de tema',
      path: ['brandID'],
    },
  )

export const BatchUpdateMentionsSchema = z
  .object({
    mentionIds: z
      .array(
        z
          .string()
          .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_\d+$/,
            'ID deve estar no formato uuid_brandInternalID',
          ),
      )
      .nonempty(),
    updates: z
      .object({
        brandID: z.string().uuid().optional(),
        polarityInternalID: z.number().positive().finite().optional(),
        roleInternalID: z.number().positive().finite().optional(),
        approachInternalID: z.number().positive().finite().optional(),
        themeUpdates: z
          .array(
            z.object({
              oldThemeInternalID: z.number().positive().finite(),
              newThemeInternalID: z.number().positive().finite(),
            }),
          )
          .optional(),
        themeAdditions: z
          .array(
            z.object({
              themeGroupInternalID: z.number().positive().finite(),
              themeInternalID: z.number().positive().finite(),
            }),
          )
          .optional(),
        themeDeletions: z
          .array(
            z.object({
              themeInternalID: z.number().positive().finite(),
            }),
          )
          .optional(),
        themeReplacements: z
          .array(
            z.object({
              themeGroupInternalID: z.number().positive().finite(),
              themeInternalID: z.number().positive().finite(),
            }),
          )
          .optional(),
        keyMessageAdditions: z
          .array(
            z.object({
              messageOrder: z.number().positive().finite(),
            }),
          )
          .optional(),
        keyMessageDeletions: z
          .array(
            z.object({
              messageOrder: z.number().positive().finite(),
            }),
          )
          .optional(),
      })
      .strict()
      .refine(
        (data) => {
          return Boolean(
            data.polarityInternalID ||
              data.roleInternalID ||
              data.approachInternalID ||
              data.themeUpdates?.length ||
              data.themeAdditions?.length ||
              data.themeDeletions?.length ||
              data.themeReplacements?.length ||
              data.keyMessageAdditions?.length ||
              data.keyMessageDeletions?.length,
          )
        },
        {
          message: 'Pelo menos um campo deve ser atualizado',
          path: ['updates'],
        },
      ),
  })
  .strict()

export const BatchDeleteMentionsSchema = z
  .object({
    mentionIds: z
      .array(
        z
          .string()
          .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_\d+$/,
            'ID deve estar no formato uuid_brandInternalID',
          ),
      )
      .nonempty(),
  })
  .strict()

export const AuditHistoryEntityTypeSchema = z.enum(['fpost', 'ctemasdepost'])
