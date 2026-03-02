import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpStatus,
  Query,
} from '@nestjs/common'

import { Context } from '@/domain'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils/decorators'

import { CreatePromptRulesSchema } from './PromptRules.schemas'
import {
  PromptRulesService,
  PromptRulesFullResponse,
} from './PromptRules.service'
import { CreatePromptRulesRequest } from '@shared/models'

@Controller('prompt-rules')
export class PromptRulesController {
  constructor(private readonly promptRulesService: PromptRulesService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreatePromptRulesRequest,
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, request.companyID)
    if (authError) throw new ForbiddenException()

    const validation = CreatePromptRulesSchema.safeParse(request)
    if (!validation.success) {
      throw new BadRequestException({
        message: 'Dados inválidos',
        errors: validation.error.issues,
      })
    }

    return this.promptRulesService.create(ctx, validation.data)
  }

  @Get('/')
  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGetByCompany(
    @RequestContext() ctx: Context,
    @Query('companyID') companyID: string,
  ): Promise<PromptRulesFullResponse> {
    if (!companyID) {
      throw new BadRequestException('companyID é obrigatório')
    }

    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    return this.promptRulesService.getByCompanyID(ctx, companyID)
  }
}
