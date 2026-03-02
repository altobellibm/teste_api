import { z } from 'zod'
import { CreateCenaRequest } from '@shared/models'

const coerceToSafeNumber = z.preprocess((val) => {
  const n = Number(val)
  return isNaN(n) ? 0 : n
}, z.number())

const MultiplierStatsSchema = z.object({
  likes: coerceToSafeNumber,
  comments: coerceToSafeNumber,
  shares: coerceToSafeNumber,
})

const MultiplierStatsNoShareSchema = z.object({
  likes: coerceToSafeNumber,
  comments: coerceToSafeNumber,
})

const MultiplierStatsTikTokSchema = z.object({
  likes: coerceToSafeNumber,
  comments: coerceToSafeNumber,
  shares: coerceToSafeNumber,
  saveds: coerceToSafeNumber,
})

const UltraPerformanceSchema = z.object({
  filterLikesMeta: coerceToSafeNumber,
  filterCommentsMeta: coerceToSafeNumber,
  filterSharesMeta: coerceToSafeNumber,
  filterLikesYoutube: coerceToSafeNumber,
  filterCommentsYoutube: coerceToSafeNumber,
  filterLikesTiktok: coerceToSafeNumber,
  filterCommentsTiktok: coerceToSafeNumber,
  filterSharesTiktok: coerceToSafeNumber,
  extraPointP95: coerceToSafeNumber,
  multipliers: z.object({
    facebook: MultiplierStatsSchema,
    x: MultiplierStatsSchema,
    instagram: MultiplierStatsNoShareSchema,
    youtube: MultiplierStatsNoShareSchema,
    tiktok: MultiplierStatsTikTokSchema,
  }),
})

const SocialRequestSchema = z.object({
  interactionsWeight: coerceToSafeNumber,
  likesP95: coerceToSafeNumber,
  likesP95P99: coerceToSafeNumber,
  likesP99: coerceToSafeNumber,
  commentsP95: coerceToSafeNumber,
  commentsP95P99: coerceToSafeNumber,
  commentsP99: coerceToSafeNumber,
  approachMultiplier: coerceToSafeNumber,
  socialApproachData: z.record(coerceToSafeNumber),
  channelMultiplier: coerceToSafeNumber,
  socialVehicleData: z.record(coerceToSafeNumber),
  complementaryMultiplier: coerceToSafeNumber,
  keyMessage: coerceToSafeNumber,
  ultraPerformance: UltraPerformanceSchema,
})

const MediaTypeFormatSchema = z.object({
  format: z.object({
    P: coerceToSafeNumber,
    M: coerceToSafeNumber,
    G: coerceToSafeNumber,
  }),
})

const PressRequestSchema = z.object({
  formatWeight: coerceToSafeNumber,
  mediaTypeData: z.object({
    printedAndOnline: MediaTypeFormatSchema,
    tv: MediaTypeFormatSchema,
    radio: MediaTypeFormatSchema,
  }),
  approachMultiplier: coerceToSafeNumber,
  pressApproachData: z.record(coerceToSafeNumber),
  vehicleMultiplier: coerceToSafeNumber,
  pressVehicleData: z.record(coerceToSafeNumber),
  complementaryMultiplier: coerceToSafeNumber,
  keyMessage: coerceToSafeNumber,
  spokespersonMentioned: coerceToSafeNumber,
  titleMention: coerceToSafeNumber,
})

export const CreateCenaSchema = z.object({
  companyID: z.string().optional(),
  social: z.object({
    dataSourceID: coerceToSafeNumber,
    data: SocialRequestSchema,
  }),
  press: z.object({
    dataSourceID: coerceToSafeNumber,
    data: PressRequestSchema,
  }),
  favorability: z.object({
    positive: coerceToSafeNumber,
    favorable: coerceToSafeNumber,
    unfavorable: coerceToSafeNumber,
    negative: coerceToSafeNumber,
  }),
}) as z.ZodType<CreateCenaRequest>
