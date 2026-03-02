import { Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  PromptRule,
  PromptRuleDAO,
  PromptType,
  RuleType,
} from '@/domain/PromptRule'
import { Logger } from '@/domain/shared/Logger'

export interface GetPromptRulesInput {
  companyID: string
}

const DEFAULT_NEUTRAL_RULES = [
  'For mencionada em postagem que não contenha uma carga emocional forte, focando em informação, contexto ou situações onde a responsabilidade é compartilhada ou não diretamente atribuída à ela',
  'For mencionada em postagem com variações de um contexto neutro',
]

const CONSTANTS = {
  SOCIAL_MEDIA_DS_ID: 1,
  PRESS_DS_ID: 2,
}

export class GetPromptRulesUseCase {
  private readonly logger: Logger
  private readonly companyDAO: CompanyDAO
  private readonly promptRuleDAO: PromptRuleDAO

  constructor(constructor: {
    logger: Logger
    companyDAO: CompanyDAO
    promptRuleDAO: PromptRuleDAO
  }) {
    this.logger = constructor.logger
    this.companyDAO = constructor.companyDAO
    this.promptRuleDAO = constructor.promptRuleDAO
  }

  async execute(
    ctx: Context,
    input: GetPromptRulesInput,
  ): PromisedResult<PromptRule[]> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [fetchError, rulesResult] = await this.promptRuleDAO.fetchMany(ctx, {
      companyID: input.companyID,
    })
    if (fetchError) return [fetchError]

    const [, rules] = rulesResult

    const socialNeutralRules = rules.filter(
      (rule) =>
        rule.ruleType === RuleType.NEUTRO &&
        rule.dataSourceID === CONSTANTS.SOCIAL_MEDIA_DS_ID,
    )
    const pressNeutralRules = rules.filter(
      (rule) =>
        rule.ruleType === RuleType.NEUTRO &&
        rule.dataSourceID === CONSTANTS.PRESS_DS_ID,
    )

    const defaultRulesToAdd: PromptRule[] = []
    const currentDate = new Date()

    if (socialNeutralRules.length === 0) {
      DEFAULT_NEUTRAL_RULES.forEach((ruleText, index) => {
        defaultRulesToAdd.push({
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          ruleType: RuleType.NEUTRO,
          ruleText,
          ruleIndex: index + 1,
          dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
          startDate: currentDate,
          endDate: undefined,
        })
      })
    }

    if (pressNeutralRules.length === 0) {
      DEFAULT_NEUTRAL_RULES.forEach((ruleText, index) => {
        defaultRulesToAdd.push({
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          ruleType: RuleType.NEUTRO,
          ruleText,
          ruleIndex: index + 1,
          dataSourceID: CONSTANTS.PRESS_DS_ID,
          startDate: currentDate,
          endDate: undefined,
        })
      })
    }

    return [undefined, [...rules, ...defaultRulesToAdd]]
  }
}
