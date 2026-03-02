import { Context, PromisedResult } from '@/domain'
import { Approach, ApproachDAO } from '@/domain/Approach'
import { CenaDAO } from '@/domain/Cena'
import {
  CenaUltraFilters,
  CenaUltraFiltersDAO,
} from '@/domain/CenaUltraFilters'
import { Channel, ChannelDAO } from '@/domain/Channel'
import {
  InteractionWeight,
  InteractionWeightDAO,
} from '@/domain/InteractionWeight'
import { Polarity, PolarityDAO } from '@/domain/Polarity'
import { Role, RoleDAO } from '@/domain/Role'

export class GetCenaUseCase {
  constructor(
    private readonly roleDAO: RoleDAO,
    private readonly approachDAO: ApproachDAO,
    private readonly interactionWeightDAO: InteractionWeightDAO,
    private readonly ultraFiltersDAO: CenaUltraFiltersDAO,
    private readonly polarityDAO: PolarityDAO,
    private readonly cenaDAO: CenaDAO,
    private readonly channelDAO: ChannelDAO,
  ) {}

  async execute(ctx: Context): PromisedResult<any> {
    const pagination = { limit: 100, offset: 0 }
    const samplePagination = { limit: 1, offset: 0 }

    const socialTypes = ['FACEBOOK', 'INSTAGRAM', 'X', 'TWITTER', 'YOUTUBE']
    const tierTypes = [
      'SUPER TIER',
      'TIER 1',
      'TIER 2',
      'TIER 3',
      'TIER 4',
      'TIER 5',
    ]

    const [mainResults, channelResults] = await Promise.all([
      Promise.all([
        this.roleDAO.fetchMany(ctx, { dataSourceID: 1 }, pagination),
        this.roleDAO.fetchMany(ctx, { dataSourceID: 2 }, pagination),
        this.approachDAO.fetchMany(ctx, {}, pagination),
        this.interactionWeightDAO.fetchMany(ctx, {}, pagination),
        this.ultraFiltersDAO.fetchMany(ctx, {}, pagination),
        this.polarityDAO.fetchMany(ctx, {}, pagination),
        this.cenaDAO.fetchMany(ctx, { dataSourceID: 1 }, samplePagination),
        this.cenaDAO.fetchMany(ctx, { dataSourceID: 2 }, samplePagination),
      ]),
      Promise.all([
        ...socialTypes.map((type) =>
          this.channelDAO.fetchMany(ctx, { name: type }, samplePagination),
        ),
        ...tierTypes.map((tier) =>
          this.channelDAO.fetchMany(ctx, { tier: tier }, samplePagination),
        ),
      ]),
    ])

    const [
      [errRoleSocial, roleSocial],
      [errRolePress, rolePress],
      [errApproach, approach],
      [errInteractionWeight, interactionWeight],
      [errUltraFilter, ultraFilter],
      [errPolarity, polarity],
      [errCenaSocial, cenaSocial],
      [errCenaPress, cenaPress],
    ] = mainResults

    const firstError =
      errRoleSocial ||
      errRolePress ||
      errApproach ||
      errInteractionWeight ||
      errUltraFilter ||
      errPolarity ||
      errCenaSocial ||
      errCenaPress

    if (firstError) {
      return [firstError]
    }

    const allChannels = channelResults.flatMap((res: any) => {
      const successData = res?.[1]

      if (!successData) return []

      if (Array.isArray(successData) && Array.isArray(successData[1])) {
        return successData[1]
      }

      if (Array.isArray(successData)) {
        return successData
      }

      return successData.items || []
    })

    const vehicleData = this.buildVehicleData(allChannels)

    const allRoles = [roleSocial?.[1] || [], rolePress?.[1] || []]

    const approachData = this.buildApproachData(allRoles || [])

    const cenaSocialList = cenaSocial?.[1] || []
    const cenaSocialItem =
      Array.isArray(cenaSocialList) ? cenaSocialList[0] : cenaSocialList

    const cenaPressList = cenaPress?.[1] || []
    const cenaPressItem =
      Array.isArray(cenaPressList) ? cenaPressList[0] : cenaPressList

    const response = {
      social: {
        data: {
          interactionsWeight: cenaSocialItem.weightInteractions,
          likesP95: cenaSocialItem.likePointsP95,
          likesP95P99: cenaSocialItem.likePointsP95ToP99,
          likesP99: cenaSocialItem.likePointsGteP99,
          commentsP95: cenaSocialItem.commentSharePointsP95,
          commentsP95P99: cenaSocialItem.commentSharePointsP95ToP99,
          commentsP99: cenaSocialItem.commentSharePointsGteP99,
          approachMultiplier: cenaSocialItem.approachWeight,
          channelMultiplier: cenaSocialItem.vehicleWeight,
          complementaryMultiplier: cenaSocialItem.complementaryVariablesWeight,
          keyMessage: cenaSocialItem.keyMessageWeight,
          extraPointP95: cenaSocialItem.ultraPerformanceWeight,
          socialApproachData: approachData.social,
          socialVehicleData: vehicleData.social,
          ultraPerformance: this.buildUltraPerformanceData(
            ultraFilter?.[1] || [],
            interactionWeight?.[1] || [],
          ),
        },
      },
      press: {
        data: {
          formatWeight: cenaPressItem.formatWeight,
          approachMultiplier: cenaPressItem.approachWeight,
          vehicleMultiplier: cenaPressItem.vehicleWeight,
          complementaryMultiplier: cenaPressItem.complementaryVariablesWeight,
          keyMessage: cenaPressItem.keyMessageWeight,
          spokespersonMentioned: cenaPressItem.spokespersonWeight,
          titleMention: cenaPressItem.titleMentionWeight,
          pressApproachData: approachData.press,
          pressVehicleData: vehicleData.press,
          mediaTypeData: this.buildMediaTypeData(approach?.[1] || []),
        },
      },
      favorability: this.buildFavorabilityData(polarity?.[1]),
    }

    return [undefined, response]
  }

  private buildApproachData(items: Role[][]) {
    const ROLE_MAP: Record<string, string> = {
      PROTAGONISTA: 'protagonista',
      COADJUVANTE: 'coadjuvante',
      CITACAO: 'citacao',
    }

    const flatItems = items.flat()

    const social: Record<string, number> = {}
    const press: Record<string, number> = {}

    flatItems.forEach((item) => {
      const name = (item.name || '').toUpperCase()
      const key = ROLE_MAP[name]

      if (key) {
        const value = Number(item.weight)

        if (item.dataSourceID === 1) {
          social[key] = value
        } else if (item.dataSourceID === 2) {
          press[key] = value
        }
      }
    })

    return { social, press }
  }

  private buildVehicleData(items: Channel[]) {
    const SOCIAL_MAP: Record<string, string> = {
      FACEBOOK: 'facebook',
      INSTAGRAM: 'instagram',
      X: 'x',
      TWITTER: 'x',
      YOUTUBE: 'youtube',
    }

    const TIER_MAP: Record<string, string> = {
      'SUPER TIER': 'supertier',
      'TIER 1': 'tier1',
      'TIER 2': 'tier2',
      'TIER 3': 'tier3',
      'TIER 4': 'tier4',
      'TIER 5': 'tier5',
    }

    const social: Record<string, number> = {}
    const press: Record<string, number> = {}

    items.forEach((item) => {
      const type = (item.name || '').toUpperCase().trim()
      const socialKey = SOCIAL_MAP[type]

      if (socialKey) {
        social[socialKey] = Number(item.weight)
      }

      const tierLabel = (item.tier || '').toUpperCase()
      const tierKey = TIER_MAP[tierLabel]

      if (tierKey) {
        press[tierKey] = Number(item.tierWeight)
      }
    })

    return { social, press }
  }

  private buildMediaTypeData(items: Approach[]) {
    const printedMap: Record<string, number> = {}
    const tvMap: Record<string, number> = {}
    const radioMap: Record<string, number> = {}

    items.forEach((item) => {
      const rawName = item.name || ''
      const name = rawName.toString().toUpperCase().trim()
      const weight = Number(item.weight ?? 0)

      const sizeMatch = name.match(/\(([PMG])\)/)

      if (sizeMatch) {
        const size = sizeMatch[1]

        if (name.includes('TV')) {
          tvMap[size] = weight
        } else if (name.includes('RADIO')) {
          radioMap[size] = weight
        } else {
          printedMap[size] = weight
        }
      }
    })

    return {
      printedAndOnline: { format: printedMap },
      tv: { format: tvMap },
      radio: { format: radioMap },
    }
  }

  private buildUltraPerformanceData(
    filters: CenaUltraFilters[],
    weights: InteractionWeight[],
  ) {
    const CHANNEL_MAP: Record<string, string> = {
      FACEBOOK: 'facebook',
      INSTAGRAM: 'instagram',
      TWITTER: 'x',
      X: 'x',
      YOUTUBE: 'youtube',
      TIKTOK: 'tiktok',
    }

    const INTERACTION_MAP: Record<string, string> = {
      CURTIDAS: 'likes',
      COMENTARIOS: 'comments',
      COMPARTILHAMENTOS: 'shares',
      SALVOS: 'saveds',
    }

    const getFilterVal = (channel: string, field: string) => {
      const found = filters.find((i) => i.channel === channel)
      return found ? Number(found[field]) : 0
    }

    const multipliersObj: Record<string, Record<string, number>> = {}

    weights.forEach((w) => {
      const rawChannel = (w.network || '').toUpperCase()
      const rawInteraction = (w.interaction || '').toUpperCase()

      const frontChannelKey = CHANNEL_MAP[rawChannel]
      const frontInterKey = INTERACTION_MAP[rawInteraction]

      if (frontChannelKey && frontInterKey) {
        if (!multipliersObj[frontChannelKey]) {
          multipliersObj[frontChannelKey] = {}
        }
        multipliersObj[frontChannelKey][frontInterKey] = Number(w.weight)
      }
    })

    return {
      filterLikesMeta: getFilterVal('FACEBOOK', 'minLikes'),
      filterCommentsMeta: getFilterVal('FACEBOOK', 'minComments'),
      filterSharesMeta: getFilterVal('FACEBOOK', 'minShares'),
      filterLikesYoutube: getFilterVal('YOUTUBE', 'minLikes'),
      filterCommentsYoutube: getFilterVal('YOUTUBE', 'minComments'),
      filterLikesTiktok: getFilterVal('TIKTOK', 'minLikes'),
      filterCommentsTiktok: getFilterVal('TIKTOK', 'minComments'),
      filterSharesTiktok: getFilterVal('TIKTOK', 'minShares'),
      multipliers: multipliersObj,
    }
  }

  private buildFavorabilityData(items: Polarity[] = []) {
    const result = { positive: 0, favorable: 0, negative: 0, unfavorable: 0 }

    const POLARITY_MAP: Record<string, string> = {
      POSITIVO: 'positive',
      FAVORAVEL: 'favorable',
      NEGATIVO: 'negative',
      DESFAVORAVEL: 'unfavorable',
    }

    items.forEach((item) => {
      const key = POLARITY_MAP[item.value]

      if (key && key in result) {
        result[key as keyof typeof result] = Number(item.weight)
      }
    })

    return result
  }
}
