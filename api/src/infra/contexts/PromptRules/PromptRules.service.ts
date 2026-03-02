import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'

import { TransactionalExecutor } from '@/infra/modules/sql'
import { Context, ResourceNotFoundError } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { PromptDAO } from '@/domain/Prompt'
import { PromptRule, PromptRuleDAO } from '@/domain/PromptRule'
import { PromptTermDAO, PromptTerm } from '@/domain/PromptTerm'
import { PromptFocusDAO, PromptFocus } from '@/domain/PromptFocus'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { InvalidInputError } from '@/logic/shared'
import { CreatePromptRulesUseCase } from '@/logic/promptRule/CreatePromptRules.usecase'
import { GetPromptRulesUseCase } from '@/logic/promptRule/GetPromptRules.usecase'
import { CreatePromptRulesRequest } from '@shared/models'

export interface PromptRulesResponse {
  companyID: string
  promptType: string
  ruleIndex: number
  ruleText: string
  ruleType: string
  startDate: string
  dataSourceID: number
}

export interface PromptRulesFullResponse {
  rules: PromptRulesResponse[]
  focus: PromptFocus[]
  terms: PromptTerm[]
  excludedFavorabilityDataSources: number[]
}

@Injectable()
export class PromptRulesService {
  constructor(
    private readonly transactionalExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.PromptRuleDAO)
    private readonly promptRuleDAO: PromptRuleDAO,
    @Inject(InjectionKeys.PromptTermDAO)
    private readonly promptTermDAO: PromptTermDAO,
    @Inject(InjectionKeys.PromptFocusDAO)
    private readonly promptFocusDAO: PromptFocusDAO,
    @Inject(InjectionKeys.PromptDAO)
    private readonly promptDAO: PromptDAO,
  ) {}

  async create(ctx: Context, request: CreatePromptRulesRequest): Promise<void> {
    return this.transactionalExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreatePromptRulesUseCase({
          logger: this.logger,
          companyDAO: this.companyDAO,
          promptRuleDAO: this.promptRuleDAO,
          promptTermDAO: this.promptTermDAO,
          promptFocusDAO: this.promptFocusDAO,
          promptDAO: this.promptDAO,
        })

        const input = {
          companyID: request.companyID,
          globalRules: request.globalRules?.rules,
          socialClientFocus: request.socialClientFocus,
          socialCompetitorFocus: request.socialCompetitorFocus,
          pressClientFocus: request.pressClientFocus,
          pressCompetitorFocus: request.pressCompetitorFocus,
          rules: request.rules,
          excludedFavorabilityDataSources:
            request.excludedFavorabilityDataSources,
        }

        const [error] = await useCase.execute(txCtx, input)
        if (error) {
          this.logger.error(ctx, 'failed to create prompt rules', error)

          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException('Empresa não encontrada')
          }

          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }

          throw new InternalServerErrorException(
            'Erro inesperado ao criar regras de prompt',
          )
        }
      },
    )
  }

  async getByCompanyID(
    ctx: Context,
    companyID: string,
  ): Promise<PromptRulesFullResponse> {
    const rulesUseCase = new GetPromptRulesUseCase({
      logger: this.logger,
      companyDAO: this.companyDAO,
      promptRuleDAO: this.promptRuleDAO,
    })

    const [rulesError, promptRules] = await rulesUseCase.execute(ctx, {
      companyID,
    })
    if (rulesError) {
      this.logger.error(ctx, 'failed to fetch prompt rules', rulesError)

      if (Errors.matchError(rulesError, ResourceNotFoundError)) {
        throw new NotFoundException('Empresa não encontrada')
      }

      throw new InternalServerErrorException(
        'Erro inesperado ao buscar regras de prompt',
      )
    }

    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(ctx, 'failed to fetch company', companyError)
      throw new InternalServerErrorException(
        'Erro inesperado ao buscar empresa',
      )
    }

    const [focusError, focusData] = await this.promptFocusDAO.fetchByCompanyID(
      ctx,
      companyID,
    )
    if (focusError) {
      this.logger.error(ctx, 'failed to fetch prompt focus', focusError)
      throw new InternalServerErrorException(
        'Erro inesperado ao buscar foco de prompt',
      )
    }

    const [termsError, termsData] = await this.promptTermDAO.fetchByCompanyID(
      ctx,
      companyID,
    )
    if (termsError) {
      this.logger.error(ctx, 'failed to fetch prompt terms', termsError)
      throw new InternalServerErrorException(
        'Erro inesperado ao buscar termos de prompt',
      )
    }

    return {
      rules: promptRules.map(this.mapToResponse),
      focus: focusData || [],
      terms: termsData || [],
      excludedFavorabilityDataSources:
        company.excludedFavorabilityDataSources ?? [],
    }
  }

  private mapToResponse(promptRule: PromptRule): PromptRulesResponse {
    const startDate =
      promptRule.startDate instanceof Date ?
        promptRule.startDate
      : new Date(promptRule.startDate)
    return {
      companyID: promptRule.companyID,
      promptType: promptRule.promptType,
      ruleIndex: promptRule.ruleIndex,
      ruleText: promptRule.ruleText,
      ruleType: promptRule.ruleType,
      startDate: startDate.toISOString().split('T')[0],
      dataSourceID: promptRule.dataSourceID,
    }
  }
}
