import { z } from 'zod'

const PolarityEnum = z.enum([
  'POSITIVO',
  'NEGATIVO',
  'FAVORAVEL',
  'DESFAVORAVEL',
  'NEUTRO',
  'POSITIVO_FAVORAVEL',
  'NEGATIVO_DESFAVORAVEL',
  'COMPLEMENT_PROMPT_1',
  'COMPLEMENT_PROMPT_2',
])

const TermSchema = z.string().min(1).max(300)

export const PromptRuleInputSchema = z
  .object({
    polarity: PolarityEnum,
    isGeneral: z.boolean(),
    rules: z
      .array(
        z
          .string()
          .min(1, 'Regra não pode estar vazia')
          .max(2000, 'Regra muito longa (máximo 2000 caracteres)'),
      )
      .min(0, 'Regras são opcionais')
      .max(15, 'Máximo de 15 regras por tipo'),
    dataSourceID: z.number(),
    publishers: z.array(TermSchema).optional(),
    channels: z.array(TermSchema).optional(),
    proprietaryTerms: z.array(TermSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.polarity === 'NEUTRO' ||
      data.polarity === 'COMPLEMENT_PROMPT_1' ||
      data.polarity === 'COMPLEMENT_PROMPT_2'
    ) {
      if (data.publishers && data.publishers.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Publishers não são permitidos para polaridade ${data.polarity}`,
          path: ['publishers'],
        })
      }
      if (data.channels && data.channels.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Channels não são permitidos para polaridade ${data.polarity}`,
          path: ['channels'],
        })
      }
      if (data.proprietaryTerms && data.proprietaryTerms.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Termos proprietários não são permitidos para polaridade ${data.polarity}`,
          path: ['proprietaryTerms'],
        })
      }
    } else {
      if (data.dataSourceID === 1) {
        if (data.channels !== undefined && data.channels.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Channels não são permitidos para Redes Sociais',
            path: ['channels'],
          })
        }
      }
      if (data.dataSourceID === 2) {
        if (data.publishers !== undefined && data.publishers.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Publishers não são permitidos para Imprensa',
            path: ['publishers'],
          })
        }
      }
    }
  })

const GlobalRulesSchema = z.object({
  rules: z
    .array(
      z
        .string()
        .min(1, 'Regra não pode estar vazia')
        .max(2000, 'Regra muito longa (máximo 2000 caracteres)'),
    )
    .min(0, 'Regras globais são opcionais')
    .max(15, 'Máximo de 15 regras globais'),
})

export const CreatePromptRulesSchema = z
  .object({
    companyID: z.string().uuid(),
    socialClientFocus: z.array(z.string().min(1).max(300)).optional(),
    socialCompetitorFocus: z.array(z.string().min(1).max(300)).optional(),
    pressClientFocus: z.array(z.string().min(1).max(300)).optional(),
    pressCompetitorFocus: z.array(z.string().min(1).max(300)).optional(),
    excludedFavorabilityDataSources: z.array(z.number()).optional(),
    globalRules: GlobalRulesSchema.optional(),
    rules: z
      .array(PromptRuleInputSchema)
      .max(30, 'Máximo de 30 grupos de regras'),
  })
  .refine((data) => {
    const totalRules =
      data.rules.reduce((sum, group) => sum + group.rules.length, 0) +
      (data.globalRules?.rules.length || 0)
    return totalRules <= 300
  }, 'Número máximo de regras excedido (300 total)')
