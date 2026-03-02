import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common'

import {
  BatchUpdateMentionsRequest,
  ExportMentionsResponse,
  MentionHistoryEntry,
  MentionResponse,
  Paged,
  SearchResponse,
  UpdateMentionRequest,
} from '@shared/models'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { Context, Paginator } from '@/domain'

import { createMentionPaginator, Mention } from '@/domain/Mentions'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import {
  BatchDeleteMentionsSchema,
  BatchUpdateMentionsSchema,
  ListMentionsSchema,
  UpdateMentionSchema,
} from './Mentions.schemas'
import { ListInput, MentionsService } from './Mentions.service'

@Controller('companies/:companyID/mentions')
export class MentionsController {
  constructor(private readonly service: MentionsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
  })
  async handleListMentions(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body()
    body: {
      startDate: string
      endDate: string
      brandIDs: string[]
      startTime?: string
      endTime?: string
      polarities?: string[]
      excludedPolarities?: string[]
      channelInternalIDs?: number[]
      excludedChannelInternalIDs?: number[]
      roleInternalIDs?: number[]
      excludedRoleInternalIDs?: number[]
      themeGroupInternalIDs: number[]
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
      page?: number
      size?: number
      orderBy?: string
      approachInternalIDs?: number[]
      excludedApproachInternalIDs?: number[]
      engagementType?: string
      engagementMin?: number
      engagementMax?: number
      spokespersonInternalIDs?: number[]
      excludedSpokespersonInternalIDs?: number[]
      hasChanges?: boolean
      hasContentIssues?: boolean
    },
  ): Promise<Paged<MentionResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const parsedBody = ListMentionsSchema.safeParse({
      ...body,
      companyID,
    })

    if (!parsedBody.success) {
      throw new BadRequestException(
        parsedBody.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    const paginator = createMentionPaginator(
      parsedBody.data.page,
      parsedBody.data.size,
      parsedBody.data.orderBy,
    )

    const input: ListInput = {
      companyID: parsedBody.data.companyID,
      startDate: parsedBody.data.startDate,
      endDate: parsedBody.data.endDate,
      startTime: parsedBody.data.startTime || '',
      endTime: parsedBody.data.endTime || '',
      brandIDs: parsedBody.data.brandIDs,
      themeGroupInternalIDs: parsedBody.data.themeGroupInternalIDs,
      paginator,
      ...(parsedBody.data.polarities && {
        polarities: parsedBody.data.polarities,
      }),
      ...(parsedBody.data.excludedPolarities && {
        excludedPolarities: parsedBody.data.excludedPolarities,
      }),
      ...(parsedBody.data.channelInternalIDs && {
        channelInternalIDs: parsedBody.data.channelInternalIDs,
      }),
      ...(parsedBody.data.excludedChannelInternalIDs && {
        excludedChannelInternalIDs: parsedBody.data.excludedChannelInternalIDs,
      }),
      ...(parsedBody.data.roleInternalIDs && {
        roleInternalIDs: parsedBody.data.roleInternalIDs,
      }),
      ...(parsedBody.data.excludedRoleInternalIDs && {
        excludedRoleInternalIDs: parsedBody.data.excludedRoleInternalIDs,
      }),
      ...(parsedBody.data.themeInternalIDs && {
        themeInternalIDs: parsedBody.data.themeInternalIDs,
      }),
      ...(parsedBody.data.excludedThemeInternalIDs && {
        excludedThemeInternalIDs: parsedBody.data.excludedThemeInternalIDs,
      }),
      ...(parsedBody.data.publisherInternalIDs && {
        publisherInternalIDs: parsedBody.data.publisherInternalIDs,
      }),
      ...(parsedBody.data.excludedPublisherInternalIDs && {
        excludedPublisherInternalIDs:
          parsedBody.data.excludedPublisherInternalIDs,
      }),
      ...(parsedBody.data.sourceInternalIDs && {
        sourceInternalIDs: parsedBody.data.sourceInternalIDs,
      }),
      ...(parsedBody.data.excludedSourceInternalIDs && {
        excludedSourceInternalIDs: parsedBody.data.excludedSourceInternalIDs,
      }),
      ...(parsedBody.data.content && { content: parsedBody.data.content }),
      ...(parsedBody.data.approachInternalIDs && {
        approachInternalIDs: parsedBody.data.approachInternalIDs,
      }),
      ...(parsedBody.data.excludedApproachInternalIDs && {
        excludedApproachInternalIDs:
          parsedBody.data.excludedApproachInternalIDs,
      }),
      ...(parsedBody.data.engagementType && {
        engagementType: parsedBody.data.engagementType,
      }),
      ...(parsedBody.data.engagementMin && {
        engagementMin: parsedBody.data.engagementMin,
      }),
      ...(parsedBody.data.engagementMax && {
        engagementMax: parsedBody.data.engagementMax,
      }),
      ...(parsedBody.data.spokespersonInternalIDs && {
        spokespersonInternalIDs: parsedBody.data.spokespersonInternalIDs,
      }),
      ...(parsedBody.data.excludedSpokespersonInternalIDs && {
        excludedSpokespersonInternalIDs:
          parsedBody.data.excludedSpokespersonInternalIDs,
      }),
      ...(parsedBody.data.profileNames && {
        profileNames: parsedBody.data.profileNames,
      }),
      ...(parsedBody.data.excludedProfileNames && {
        excludedProfileNames: parsedBody.data.excludedProfileNames,
      }),
      ...(parsedBody.data.hasChanges !== undefined && {
        hasChanges: parsedBody.data.hasChanges,
      }),
      ...(parsedBody.data.hasContentIssues !== undefined && {
        hasContentIssues: parsedBody.data.hasContentIssues,
      }),
      ...(parsedBody.data.excludedThemeGroupInternalIDs && {
        excludedThemeGroupInternalIDs:
          parsedBody.data.excludedThemeGroupInternalIDs,
      }),
    }

    return this.service.listMentions(ctx, input)
  }

  @Endpoint({
    path: '/batch',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleBatchUpdateMentions(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: BatchUpdateMentionsRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = BatchUpdateMentionsSchema.safeParse(request)
    if (!validation.success) {
      throw new BadRequestException(
        validation.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    return this.service.batchUpdateMentions(
      ctx,
      companyID,
      validation.data.mentionIds,
      validation.data.updates,
    )
  }

  @Endpoint({
    path: '/batch',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleBatchDeleteMentions(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: { mentionIds: string[] },
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = BatchDeleteMentionsSchema.safeParse(request)
    if (!validation.success) {
      throw new BadRequestException(
        validation.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    return this.service.batchDeleteMentions(
      ctx,
      companyID,
      validation.data.mentionIds,
    )
  }

  @Endpoint({
    path: '/:mentionID',
    method: HttpMethod.PATCH,
    responseCode: HttpStatus.OK,
  })
  async handleUpdateMention(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
    @Body() request: UpdateMentionRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = UpdateMentionSchema.safeParse(request)
    if (validation.error) throw new BadRequestException('requisição inválida!')

    return this.service.updateMention(ctx, companyID, mentionID, request)
  }

  @Endpoint({
    path: '/:mentionID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleDeleteMention(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.deleteMention(ctx, companyID, mentionID)
  }

  @Endpoint({
    path: '/download',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
  })
  async handleExportMentions(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body()
    body: {
      startDate: string
      endDate: string
      brandIDs: string[]
      startTime?: string
      endTime?: string
      polarities?: string[]
      channelInternalIDs?: number[]
      roleInternalIDs?: number[]
      themeGroupInternalIDs: number[]
      themeInternalIDs?: number[]
      publisherInternalIDs?: number[]
      sourceInternalIDs?: number[]
      profileNames?: string[]
      content?: string
      approachInternalIDs?: number[]
      engagementType?: string
      engagementMin?: number
      engagementMax?: number
      spokespersonInternalIDs?: number[]
      hasChanges?: boolean
      hasContentIssues?: boolean
    },
  ): Promise<ExportMentionsResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const parsedBody = ListMentionsSchema.safeParse({
      ...body,
      companyID,
      size: 9999999,
    })

    if (!parsedBody.success) {
      throw new BadRequestException(
        parsedBody.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    const paginator: Paginator<Mention> = getPaginator(
      parsedBody.data.page,
      parsedBody.data.size,
      parsedBody.data.orderBy,
    )

    const input: ListInput = {
      companyID: parsedBody.data.companyID,
      startDate: parsedBody.data.startDate,
      endDate: parsedBody.data.endDate,
      startTime: parsedBody.data.startTime || '',
      endTime: parsedBody.data.endTime || '',
      brandIDs: parsedBody.data.brandIDs,
      themeGroupInternalIDs: parsedBody.data.themeGroupInternalIDs,
      paginator,
      ...(parsedBody.data.polarities && {
        polarities: parsedBody.data.polarities,
      }),
      ...(parsedBody.data.channelInternalIDs && {
        channelInternalIDs: parsedBody.data.channelInternalIDs,
      }),
      ...(parsedBody.data.roleInternalIDs && {
        roleInternalIDs: parsedBody.data.roleInternalIDs,
      }),
      ...(parsedBody.data.themeInternalIDs && {
        themeInternalIDs: parsedBody.data.themeInternalIDs,
      }),
      ...(parsedBody.data.publisherInternalIDs && {
        publisherInternalIDs: parsedBody.data.publisherInternalIDs,
      }),
      ...(parsedBody.data.sourceInternalIDs && {
        sourceInternalIDs: parsedBody.data.sourceInternalIDs,
      }),
      ...(parsedBody.data.content && { content: parsedBody.data.content }),
      ...(parsedBody.data.approachInternalIDs && {
        approachInternalIDs: parsedBody.data.approachInternalIDs,
      }),
      ...(parsedBody.data.engagementType && {
        engagementType: parsedBody.data.engagementType,
      }),
      ...(parsedBody.data.engagementMin && {
        engagementMin: parsedBody.data.engagementMin,
      }),
      ...(parsedBody.data.engagementMax && {
        engagementMax: parsedBody.data.engagementMax,
      }),
      ...(parsedBody.data.spokespersonInternalIDs && {
        spokespersonInternalIDs: parsedBody.data.spokespersonInternalIDs,
      }),
      ...(parsedBody.data.profileNames && {
        profileNames: parsedBody.data.profileNames,
      }),
      ...(parsedBody.data.hasChanges !== undefined && {
        hasChanges: parsedBody.data.hasChanges,
      }),
      ...(parsedBody.data.hasContentIssues !== undefined && {
        hasContentIssues: parsedBody.data.hasContentIssues,
      }),
    }

    const url = await this.service.exportMentions(ctx, input)
    return { url }
  }

  @Endpoint({
    path: '/:mentionID/themes/:themeID',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleDeleteThemeAssociation(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
    @Param('themeID') themeID: string,
    @Query('brandInternalID') brandID: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()
    const numericBrandID = Number(brandID)

    return this.service.deleteThemeAssociation(
      ctx,
      companyID,
      mentionID,
      parseInt(themeID, 10),
      numericBrandID,
    )
  }

  @Endpoint({
    path: '/profiles/search',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleSearchProfiles(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Query('name') name: string = '',
    @Query('size') size: number = 99999999,
  ): Promise<SearchResponse[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.searchProfiles(ctx, {
      companyID,
      name,
      size,
    })
  }

  @Endpoint({
    path: '/:mentionID/history',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetMentionHistory(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
  ): Promise<MentionHistoryEntry[]> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.getMentionHistory(ctx, companyID, mentionID)
  }

  @Endpoint({
    path: '/key-messages',
    method: HttpMethod.POST,
    responseCode: HttpStatus.OK,
  })
  async handleGetMentionKeyMessages(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: { postIDs: string[] },
  ): Promise<any> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.getMentionKeyMessages(ctx, companyID, request.postIDs)
  }

  @Endpoint({
    path: '/:mentionID/key-messages/:messageOrder',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleAddKeyMessageToMention(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
    @Param('messageOrder') messageOrder: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.addKeyMessageToMention(
      ctx,
      companyID,
      mentionID,
      parseInt(messageOrder, 10),
    )
  }

  @Endpoint({
    path: '/:mentionID/key-messages/:messageOrder',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleRemoveKeyMessageFromMention(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('mentionID') mentionID: string,
    @Param('messageOrder') messageOrder: string,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.service.removeKeyMessageFromMention(
      ctx,
      companyID,
      mentionID,
      parseInt(messageOrder, 10),
    )
  }
}
