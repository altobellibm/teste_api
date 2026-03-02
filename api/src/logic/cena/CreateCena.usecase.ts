import { Context, emptyResult, PromisedResult } from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { Cena, CenaDAO } from '@/domain/Cena'
import {
  CenaUltraFilters,
  CenaUltraFiltersDAO,
} from '@/domain/CenaUltraFilters'
import { ChannelDAO } from '@/domain/Channel'
import { Company, CompanyDAO } from '@/domain/Company'
import { DataSourceDAO } from '@/domain/DataSource'
import { InteractionWeightDAO } from '@/domain/InteractionWeight'
import { PolarityDAO } from '@/domain/Polarity'
import { RoleDAO } from '@/domain/Role'
import { CreateCenaRequest } from '@shared/models'

export class CreateCenaUseCase {
  constructor(
    private readonly companyDAO: CompanyDAO,
    private readonly dataSourceDAO: DataSourceDAO,
    private readonly cenaDAO: CenaDAO,
    private readonly ultraFiltersDAO: CenaUltraFiltersDAO,
    private readonly interactionsWeightDAO: InteractionWeightDAO,
    private readonly roleDAO: RoleDAO,
    private readonly channelDAO: ChannelDAO,
    private readonly approachDAO: ApproachDAO,
    private readonly polarityDAO: PolarityDAO,
  ) {}

  async execute(ctx: Context, input: CreateCenaRequest): PromisedResult<void> {
    let companyEntity: Company | undefined

    if (input.companyID) {
      const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
        id: input.companyID,
      })

      if (companyError) return [companyError]

      companyEntity = company
    }

    const persistencePromises: Promise<any>[] = []

    if (input.social) {
      const { dataSourceID, data: social } = input.social

      const [dataSourceError, dataSource] = await this.dataSourceDAO.fetchOne(
        ctx,
        dataSourceID,
      )

      if (dataSourceError) return [dataSourceError]

      const socialCena: Cena = {
        companyID: companyEntity?.internalID,
        company: companyEntity,
        dataSourceID: dataSource.id,
        dataSource: dataSource,
        weightInteractions: social.interactionsWeight,
        likePointsP95: social.likesP95,
        likePointsP95ToP99: social.likesP95P99,
        likePointsGteP99: social.likesP99,
        commentSharePointsP95: social.commentsP95,
        commentSharePointsP95ToP99: social.commentsP95P99,
        commentSharePointsGteP99: social.commentsP99,
        approachWeight: social.approachMultiplier,
        vehicleWeight: social.channelMultiplier,
        complementaryVariablesWeight: social.complementaryMultiplier,
        keyMessageWeight: social.keyMessage,
        ultraPerformanceWeight: social.ultraPerformance.extraPointP95,
      }

      persistencePromises.push(this.cenaDAO.save(ctx, socialCena))

      const up = social.ultraPerformance

      const metaValues = {
        minLikes: up.filterLikesMeta,
        minComments: up.filterCommentsMeta,
        minShares: up.filterSharesMeta,
      }

      const filters: CenaUltraFilters[] = [
        { channel: 'FACEBOOK', ...metaValues },
        { channel: 'INSTAGRAM', ...metaValues },
        { channel: 'TWITTER', ...metaValues },
        { channel: 'X', ...metaValues },
        {
          channel: 'YOUTUBE',
          minLikes: up.filterLikesYoutube,
          minComments: up.filterCommentsYoutube,
          minShares: 0,
        },
        {
          channel: 'TIKTOK',
          minLikes: up.filterLikesTiktok,
          minComments: up.filterCommentsTiktok,
          minShares: up.filterSharesTiktok,
        },
      ]

      filters.forEach((f) =>
        persistencePromises.push(this.ultraFiltersDAO.save(ctx, f)),
      )

      const networkMap: Record<string, string> = {
        x: 'X',
        facebook: 'FACEBOOK',
        instagram: 'INSTAGRAM',
        youtube: 'YOUTUBE',
        tiktok: 'TIKTOK',
      }

      const interactionMap: Record<string, string> = {
        likes: 'CURTIDAS',
        comments: 'COMENTARIOS',
        shares: 'COMPARTILHAMENTOS',
        saveds: 'SALVOS',
      }

      Object.entries(up.multipliers).forEach(([network, interactions]) => {
        const networkUpper =
          networkMap[network.toLowerCase()] || network.toUpperCase()

        const networksToUpdate = [networkUpper]

        if (networkUpper === 'X') {
          networksToUpdate.push('TWITTER')
        }

        networksToUpdate.forEach((targetNetwork) => {
          Object.entries(interactions).forEach(([interactionType, weight]) => {
            const name = interactionMap[interactionType.toLowerCase()]

            persistencePromises.push(
              this.interactionsWeightDAO.update(ctx, {
                network: targetNetwork,
                interaction: name,
                weight,
              }),
            )
          })
        })
      })

      const [fetchError, fetchResult] = await this.roleDAO.fetchMany(
        ctx,
        { dataSourceID },
        { limit: 100, offset: 0 },
      )

      if (fetchError) return [fetchError]

      const roles = fetchResult[1]

      const inputWeights = social.socialApproachData

      roles.forEach((role) => {
        const normalizedName = role.name.toLowerCase()

        const newWeight =
          inputWeights[normalizedName] ?? inputWeights[role.name]

        if (typeof newWeight === 'number') {
          persistencePromises.push(
            this.roleDAO.update(ctx, {
              id: role.id,
              weight: newWeight,
            }),
          )
        }
      })

      const channelMap: Record<string, string> = {
        instagram: 'Instagram',
        facebook: 'Facebook',
        x: 'X',
        twitter: 'Twitter',
        youtube: 'Youtube',
        tiktok: 'TikTok',
      }

      Object.entries(social.socialVehicleData).forEach(([key, weight]) => {
        const name = channelMap[key.toLowerCase()] || key

        persistencePromises.push(
          this.channelDAO.updateWeightByName(ctx, {
            companyInternalID: companyEntity?.internalID,
            name: name,
            weight: weight,
          }),
        )
      })
    }

    if (input.press) {
      const { dataSourceID, data: press } = input.press

      const [dataSourceError, dataSource] = await this.dataSourceDAO.fetchOne(
        ctx,
        dataSourceID,
      )

      if (dataSourceError) return [dataSourceError]

      const pressCena: Cena = {
        companyID: companyEntity?.internalID,
        company: companyEntity,
        dataSourceID: dataSourceID,
        dataSource: dataSource,
        formatWeight: press.formatWeight,
        approachWeight: press.approachMultiplier,
        vehicleWeight: press.vehicleMultiplier,
        complementaryVariablesWeight: press.complementaryMultiplier,
        keyMessageWeight: press.keyMessage,
        spokespersonWeight: press.spokespersonMentioned,
        titleMentionWeight: press.titleMention,
      }

      persistencePromises.push(this.cenaDAO.save(ctx, pressCena))

      const [fetchError, fetchResult] = await this.roleDAO.fetchMany(
        ctx,
        { dataSourceID },
        { limit: 100, offset: 0 },
      )

      if (fetchError) return [fetchError]

      const roles = fetchResult[1]

      const inputWeights = press.pressApproachData

      roles.forEach((role) => {
        const normalizedName = role.name.toLowerCase()

        const newWeight =
          inputWeights[normalizedName] ?? inputWeights[role.name]

        if (typeof newWeight === 'number') {
          persistencePromises.push(
            this.roleDAO.update(ctx, {
              id: role.id,
              weight: newWeight,
            }),
          )
        }
      })

      const tierMap: Record<string, string> = {
        supertier: 'SUPER TIER',
        tier1: 'TIER 1',
        tier2: 'TIER 2',
        tier3: 'TIER 3',
        tier4: 'TIER 4',
        tier5: 'TIER 5',
      }

      Object.entries(press.pressVehicleData).forEach(([key, weight]) => {
        const tierName = tierMap[key.toLowerCase()] || key

        persistencePromises.push(
          this.channelDAO.updateTierWeightByTier(ctx, {
            companyInternalID: companyEntity?.internalID,
            tier: tierName,
            tierWeight: weight,
          }),
        )
      })

      const mediaTypes = ['printedAndOnline', 'tv', 'radio'] as const

      mediaTypes.forEach((type) => {
        const formats = press.mediaTypeData[type].format

        Object.entries(formats).forEach(([size, weight]) => {
          const formatedName = `${this.formatMediaName(type)} (${size.toUpperCase()})`

          persistencePromises.push(
            this.approachDAO.update(ctx, { name: formatedName, weight }),
          )
        })
      })
    }

    if (input.favorability) {
      const { positive, favorable, negative, unfavorable } = input.favorability

      const [fetchError, fetchResult] = await this.polarityDAO.fetchMany(
        ctx,
        {},
        { limit: 100, offset: 0 },
      )

      if (fetchError) return [fetchError]

      const dbPolarities = fetchResult[1]

      const inputWeights: Record<string, number> = {
        POSITIVO: positive,
        FAVORAVEL: favorable,
        NEGATIVO: negative,
        DESFAVORAVEL: unfavorable,
      }

      dbPolarities.forEach((dbPolarity) => {
        const newWeight = inputWeights[dbPolarity.value]

        if (newWeight !== undefined) {
          persistencePromises.push(
            this.polarityDAO.update(ctx, {
              id: dbPolarity.id,
              weight: newWeight,
            }),
          )
        }
      })
    }

    const results = await Promise.all(persistencePromises)

    const errorResult = results.find((result) => result && result[0])

    if (errorResult) {
      return [errorResult[0]]
    }

    return emptyResult
  }

  private formatMediaName(type: string): string {
    const map: Record<string, string> = {
      printedAndOnline: 'IMPRESSOS E ONLINE',
      tv: 'TV',
      radio: 'RADIO',
    }

    return map[type] || type
  }
}
