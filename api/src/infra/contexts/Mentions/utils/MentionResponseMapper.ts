import { Injectable } from '@nestjs/common'
import { MentionResponse, MentionThemeGroupResponse } from '@shared/models'
import { Mention } from '@/domain/Mentions'

@Injectable()
export class MentionResponseMapper {
  mapToResponse(
    mentions: Mention[],
    themeGroupMap: Map<number, string>,
    keyMessagesByPostID: Map<string, any[]>,
  ): MentionResponse[] {
    return mentions.map((mention) => {
      const themeGroupsMap = new Map<number, Set<number>>()

      mention.themeIDs?.forEach((themeId, index) => {
        const groupId = mention.themeGroupIDs?.[index]
        if (groupId) {
          if (!themeGroupsMap.has(groupId)) {
            themeGroupsMap.set(groupId, new Set())
          }
          themeGroupsMap.get(groupId)!.add(themeId)
        }
      })

      const themeGroups: MentionThemeGroupResponse[] = Array.from(
        themeGroupsMap.entries(),
      ).map(([groupId, themeIds]) => ({
        internalID: groupId,
        name: themeGroupMap.get(groupId) || `Grupo ${groupId}`,
        themes: Array.from(themeIds).map((themeId) => ({
          internalID: themeId,
          name:
            mention.themes?.find((_, i) => mention.themeIDs?.[i] === themeId) ||
            `Tema ${themeId}`,
        })),
      }))

      const keyMessages = keyMessagesByPostID.get(mention.postID) || []

      return {
        postID: mention.postID,
        companyID: mention.companyID,
        channelLogoID: mention.channelLogoID,
        channelInternalID: mention.channelInternalID,
        channelName: mention.channelName,
        publisher: mention.publisher,
        profile: mention.profile,
        publication: mention.publication,
        title: mention.title,
        themes: mention.themes || [],
        themeGroupIDs: mention.themeGroupIDs || [],
        publisherType: mention.publisherType,
        publisherTypeID: mention.publisherTypeID,
        potentialReach: mention.potentialReach,
        polarity: mention.polarity,
        stars: mention.stars,
        role: mention.role,
        approach: mention.approach,
        approachInternalID: mention.approachInternalID,
        themeIDs: mention.themeIDs || [],
        brand: mention.brand,
        brandID: mention.brandID,
        brandInternalID: mention.brandInternalID,
        brandLogo: mention.brandLogo,
        hyperlink: mention.hyperlink,
        sourceInternalID: mention.sourceInternalID,
        date: mention.date,
        time: mention.time,
        followers: mention.followers,
        likes: mention.likes,
        comments: mention.comments,
        shares: mention.shares,
        views: mention.views,
        reactions: mention.reactions,
        totalInteractions: mention.totalInteractions,
        spokespersonInternalIDs: mention.spokespersonInternalIDs || [],
        spokespersons: mention.spokespersons || [],
        hasChanges: mention.hasChanges,
        hasNoContent: mention.hasNoContent,
        hasTitleEqualsContent: mention.hasTitleEqualsContent,
        hasContentIssues: mention.hasContentIssues,
        themeGroup: themeGroups,
        keyMessages,
      }
    })
  }
}
