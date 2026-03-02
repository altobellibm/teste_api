import { BaseModel, Context, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import {
  PromptRule,
  PromptRuleDAO,
  PromptType,
  RuleType,
} from '@/domain/PromptRule'
import { Logger } from '@/domain/shared/Logger'

const DEFAULT_NEUTRAL_RULES = [
  'For mencionada em postagem que não contenha uma carga emocional forte, focando em informação, contexto ou situações onde a responsabilidade é compartilhada ou não diretamente atribuída à ela',
  'For mencionada em postagem com variações de um contexto neutro',
]

const CONSTANTS = {
  SOCIAL_MEDIA_DS_ID: 1,
  PRESS_DS_ID: 2,
}

export interface InsertDefaultNeutralRulesInput {
  companyID: string
}

export class InsertDefaultNeutralRulesUseCase {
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
    input: InsertDefaultNeutralRulesInput,
  ): PromisedResult<void> {
    const [companyError] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    const [socialNeutralError, socialNeutralResults] =
      await this.promptRuleDAO.fetchMany(ctx, {
        companyID: input.companyID,
        promptType: PromptType.POLARITY_INTENSITY,
        ruleType: RuleType.NEUTRO,
        dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
      })
    if (socialNeutralError) return [socialNeutralError]

    const [pressNeutralError, pressNeutralResults] =
      await this.promptRuleDAO.fetchMany(ctx, {
        companyID: input.companyID,
        promptType: PromptType.POLARITY_INTENSITY,
        ruleType: RuleType.NEUTRO,
        dataSourceID: CONSTANTS.PRESS_DS_ID,
      })
    if (pressNeutralError) return [pressNeutralError]

    const [, socialNeutralRules] = socialNeutralResults
    const [, pressNeutralRules] = pressNeutralResults

    const currentDate = new Date()

    if (!socialNeutralRules || socialNeutralRules.length === 0) {
      for (let index = 0; index < DEFAULT_NEUTRAL_RULES.length; index++) {
        const ruleText = DEFAULT_NEUTRAL_RULES[index]
        const rule: BaseModel<PromptRule> = {
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          ruleType: RuleType.NEUTRO,
          ruleText,
          ruleIndex: index + 1,
          dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
          startDate: currentDate,
          endDate: undefined,
        }
        const [createError] = await this.promptRuleDAO.save(ctx, rule)
        if (createError) return [createError]
      }
    }

    if (!pressNeutralRules || pressNeutralRules.length === 0) {
      for (let index = 0; index < DEFAULT_NEUTRAL_RULES.length; index++) {
        const ruleText = DEFAULT_NEUTRAL_RULES[index]
        const rule: BaseModel<PromptRule> = {
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          ruleType: RuleType.NEUTRO,
          ruleText,
          ruleIndex: index + 1,
          dataSourceID: CONSTANTS.PRESS_DS_ID,
          startDate: currentDate,
          endDate: undefined,
        }
        const [createError] = await this.promptRuleDAO.save(ctx, rule)
        if (createError) return [createError]
      }
    }

    this.logger.info(
      ctx,
      `Default neutral rules created for company ${input.companyID}`,
    )

    return [undefined, undefined]
  }
}
