import { Filter } from '@/domain'
import { Mention } from '@/domain/Mentions'
import { stringToDate } from '@/infra/utils'
import { Str } from '@/domain/shared'
import { BooleanSearchParser } from './BooleanSearchParser'

export interface FilterOptions {
  companyIDs: string[]
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  brandIDs?: string[]
  polarities?: string[]
  excludedPolarities?: string[]
  channelInternalIDs?: number[]
  excludedChannelInternalIDs?: number[]
  roleNames?: string[]
  excludedRoleNames?: string[]
  themeGroupInternalIDs?: number[]
  excludedThemeGroupInternalIDs?: number[]
  themeInternalIDs?: number[]
  excludedThemeInternalIDs?: number[]
  publisherInternalIDs?: number[]
  excludedPublisherInternalIDs?: number[]
  sourceInternalIDs?: number[]
  excludedSourceInternalIDs?: number[]
  profileNames?: string[]
  excludedProfileNames?: string[]
  content?: string
  approachInternalIDs?: number[]
  excludedApproachInternalIDs?: number[]
  engagementType?: string
  engagementMin?: number
  engagementMax?: number
  spokespersonInternalIDs?: number[]
  excludedSpokespersonInternalIDs?: number[]
  hasChanges?: boolean
  hasContentIssues?: boolean
}

export class MentionFilterBuilder {
  build(options: FilterOptions): Filter<Mention> {
    const filter: Filter<Mention> = {
      companyID: { In: options.companyIDs },
      date: {
        Between: [
          stringToDate(options.startDate),
          stringToDate(options.endDate),
        ],
      },
    }

    this.applyBasicFilters(filter, options)
    this.applyTimeFilters(filter, options)
    this.applyContentFilters(filter, options)
    this.applyEngagementFilters(filter, options)
    this.applyExclusionFilters(filter, options)
    this.applyContentIssuesFilters(filter, options)

    return filter
  }

  private applyBasicFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    if (options.themeGroupInternalIDs?.length) {
      filter.themeGroupIDs = { ArrayOverlap: options.themeGroupInternalIDs }
    }

    if (options.brandIDs?.length) {
      filter.brandID = { In: options.brandIDs }
    }

    if (options.polarities?.length) {
      filter.polarity = { In: options.polarities }
    }

    if (options.channelInternalIDs?.length) {
      filter.channelInternalID = { In: options.channelInternalIDs }
    }

    if (options.roleNames?.length) {
      filter.role = { In: options.roleNames }
    }

    if (options.themeInternalIDs?.length) {
      filter.themeIDs = { ArrayOverlap: options.themeInternalIDs }
    }

    if (options.publisherInternalIDs?.length) {
      filter.publisherTypeID = { In: options.publisherInternalIDs }
    }

    if (options.sourceInternalIDs?.length) {
      filter.sourceInternalID = { In: options.sourceInternalIDs }
    }

    if (options.approachInternalIDs?.length) {
      filter.approachInternalID = { In: options.approachInternalIDs }
    }

    if (options.spokespersonInternalIDs?.length) {
      filter.spokespersonInternalIDs = {
        ArrayOverlap: options.spokespersonInternalIDs,
      }
    }

    if (options.profileNames?.length) {
      filter.profile = { In: options.profileNames }
    }

    if (options.hasChanges !== undefined) {
      filter.hasChanges = options.hasChanges
    }
  }

  private applyTimeFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    const hasValidTimeRange =
      !Str.from(options.startTime).isBlank && !Str.from(options.endTime).isBlank

    if (hasValidTimeRange) {
      filter.time = { Between: [options.startTime, options.endTime] }
    }
  }

  private applyContentFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    if (options.content) {
      filter.publication = BooleanSearchParser.buildContentFilter(
        options.content,
      )
    }
  }

  private applyEngagementFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    if (!options.engagementType) {
      return
    }

    const field = options.engagementType as keyof Pick<
      Mention,
      | 'likes'
      | 'comments'
      | 'shares'
      | 'views'
      | 'reactions'
      | 'totalInteractions'
      | 'followers'
    >

    const validFields = [
      'likes',
      'comments',
      'shares',
      'views',
      'reactions',
      'totalInteractions',
      'followers',
    ]

    if (!validFields.includes(field)) {
      return
    }

    const hasMinAndMax =
      options.engagementMin !== undefined && options.engagementMax !== undefined
    const hasOnlyMin =
      options.engagementMin !== undefined && options.engagementMax === undefined
    const hasOnlyMax =
      options.engagementMin === undefined && options.engagementMax !== undefined

    if (hasMinAndMax) {
      this.setEngagementFilter(filter, field, {
        Between: [options.engagementMin!, options.engagementMax!],
      })
      return
    }

    if (hasOnlyMin) {
      this.setEngagementFilter(filter, field, {
        MoreThan: options.engagementMin! - 1,
      })
      return
    }

    if (hasOnlyMax) {
      this.setEngagementFilter(filter, field, {
        LessThan: options.engagementMax! + 1,
      })
    }
  }

  private setEngagementFilter(
    filter: Filter<Mention>,
    field:
      | 'likes'
      | 'comments'
      | 'shares'
      | 'views'
      | 'reactions'
      | 'totalInteractions'
      | 'followers',
    operation:
      | { Between: number[] }
      | { MoreThan: number }
      | { LessThan: number },
  ): void {
    switch (field) {
      case 'likes':
        filter.likes = operation
        break
      case 'comments':
        filter.comments = operation
        break
      case 'shares':
        filter.shares = operation
        break
      case 'views':
        filter.views = operation
        break
      case 'reactions':
        filter.reactions = operation
        break
      case 'totalInteractions':
        filter.totalInteractions = operation
        break
      case 'followers':
        filter.followers = operation
        break
    }
  }

  private applyExclusionFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    if (options.excludedPolarities?.length) {
      this.applyPolarityExclusion(filter, options.excludedPolarities)
    }

    if (options.excludedChannelInternalIDs?.length) {
      this.applyChannelExclusion(filter, options.excludedChannelInternalIDs)
    }

    if (options.excludedRoleNames?.length) {
      this.applyRoleExclusion(filter, options.excludedRoleNames)
    }

    if (options.excludedThemeInternalIDs?.length) {
      this.applyThemeExclusion(filter, options.excludedThemeInternalIDs)
    }

    if (options.excludedPublisherInternalIDs?.length) {
      this.applyPublisherExclusion(filter, options.excludedPublisherInternalIDs)
    }

    if (options.excludedSourceInternalIDs?.length) {
      this.applySourceExclusion(filter, options.excludedSourceInternalIDs)
    }

    if (options.excludedApproachInternalIDs?.length) {
      this.applyApproachExclusion(filter, options.excludedApproachInternalIDs)
    }

    if (options.excludedSpokespersonInternalIDs?.length) {
      this.applySpokespersonExclusion(
        filter,
        options.excludedSpokespersonInternalIDs,
      )
    }

    if (options.excludedProfileNames?.length) {
      this.applyProfileExclusion(filter, options.excludedProfileNames)
    }
  }

  private applyPolarityExclusion(
    filter: Filter<Mention>,
    excludedValues: string[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.polarity) {
      filter.polarity = { And: [filter.polarity, excludeOperation] }
    } else {
      filter.polarity = excludeOperation
    }
  }

  private applyChannelExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.channelInternalID) {
      filter.channelInternalID = {
        And: [filter.channelInternalID, excludeOperation],
      }
    } else {
      filter.channelInternalID = excludeOperation
    }
  }

  private applyRoleExclusion(
    filter: Filter<Mention>,
    excludedValues: string[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.role) {
      filter.role = { And: [filter.role, excludeOperation] }
    } else {
      filter.role = excludeOperation
    }
  }

  private applyThemeExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { ArrayNotOverlap: excludedValues }

    if (filter.themeIDs) {
      filter.themeIDs = { And: [filter.themeIDs, excludeOperation] }
    } else {
      filter.themeIDs = excludeOperation
    }
  }

  private applyPublisherExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.publisherTypeID) {
      filter.publisherTypeID = {
        And: [filter.publisherTypeID, excludeOperation],
      }
    } else {
      filter.publisherTypeID = excludeOperation
    }
  }

  private applySourceExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.sourceInternalID) {
      filter.sourceInternalID = {
        And: [filter.sourceInternalID, excludeOperation],
      }
    } else {
      filter.sourceInternalID = excludeOperation
    }
  }

  private applyApproachExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.approachInternalID) {
      filter.approachInternalID = {
        And: [filter.approachInternalID, excludeOperation],
      }
    } else {
      filter.approachInternalID = excludeOperation
    }
  }

  private applySpokespersonExclusion(
    filter: Filter<Mention>,
    excludedValues: number[],
  ): void {
    const excludeOperation = { ArrayNotOverlap: excludedValues }

    if (filter.spokespersonInternalIDs) {
      filter.spokespersonInternalIDs = {
        And: [filter.spokespersonInternalIDs, excludeOperation],
      }
    } else {
      filter.spokespersonInternalIDs = excludeOperation
    }
  }

  private applyProfileExclusion(
    filter: Filter<Mention>,
    excludedValues: string[],
  ): void {
    const excludeOperation = { NotIn: excludedValues }

    if (filter.profile) {
      filter.profile = { And: [filter.profile, excludeOperation] }
    } else {
      filter.profile = excludeOperation
    }
  }

  private applyContentIssuesFilters(
    filter: Filter<Mention>,
    options: FilterOptions,
  ): void {
    if (!options.hasContentIssues) return
    filter.hasContentIssues = {
      Equal: true,
    }
  }
}
