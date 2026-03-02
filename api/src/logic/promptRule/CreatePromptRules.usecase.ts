import { BaseModel, Context, emptyResult, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { PromptDAO } from '@/domain/Prompt'
import {
  FocusCategory,
  PromptFocus,
  PromptFocusDAO,
} from '@/domain/PromptFocus'
import {
  PromptRule,
  PromptRuleDAO,
  PromptType,
  RuleType,
} from '@/domain/PromptRule'
import {
  PromptTerm,
  PromptTermDAO,
  TermCategory,
  TermType,
} from '@/domain/PromptTerm'
import { Logger } from '@/domain/shared/Logger'
import { InitializeDefaultPromptsUseCase } from '../prompt/InitializeDefaultPrompts.usecase'
import { InvalidInputError } from '../shared'

export interface PromptRuleInput {
  polarity:
    | 'POSITIVO'
    | 'NEGATIVO'
    | 'FAVORAVEL'
    | 'DESFAVORAVEL'
    | 'NEUTRO'
    | 'POSITIVO_FAVORAVEL'
    | 'NEGATIVO_DESFAVORAVEL'
    | 'COMPLEMENT_PROMPT_1'
    | 'COMPLEMENT_PROMPT_2'
  isGeneral: boolean
  rules: string[]
  dataSourceID: number
  publishers?: string[]
  channels?: string[]
  proprietaryTerms?: string[]
}

export interface GlobalRuleInput {
  rules: string[]
}

export interface CreatePromptRulesInput {
  companyID: string
  globalRules?: string[]
  socialClientFocus?: string[]
  socialCompetitorFocus?: string[]
  pressClientFocus?: string[]
  pressCompetitorFocus?: string[]
  rules: PromptRuleInput[]
  excludedFavorabilityDataSources?: number[]
}

const CONSTANTS = {
  SOCIAL_MEDIA_DS_ID: 1,
  PRESS_DS_ID: 2,
}

export class CreatePromptRulesUseCase {
  private readonly logger: Logger
  private readonly companyDAO: CompanyDAO
  private readonly promptRuleDAO: PromptRuleDAO
  private readonly promptTermDAO: PromptTermDAO
  private readonly promptFocusDAO: PromptFocusDAO
  private readonly promptDAO: PromptDAO

  constructor(constructor: {
    logger: Logger
    companyDAO: CompanyDAO
    promptRuleDAO: PromptRuleDAO
    promptTermDAO: PromptTermDAO
    promptFocusDAO: PromptFocusDAO
    promptDAO: PromptDAO
  }) {
    this.logger = constructor.logger
    this.companyDAO = constructor.companyDAO
    this.promptRuleDAO = constructor.promptRuleDAO
    this.promptTermDAO = constructor.promptTermDAO
    this.promptFocusDAO = constructor.promptFocusDAO
    this.promptDAO = constructor.promptDAO
  }

  private async cleanExistingData(
    ctx: Context,
    companyID: string,
  ): PromisedResult<void> {
    const [globalError] = await this.promptRuleDAO.delete(ctx, {
      companyID,
      promptType: PromptType.POLARITY_INTENSITY,
      ruleType: RuleType.GLOBAL,
    })
    if (globalError) return [globalError]

    const [priorityFirstError] = await this.promptRuleDAO.delete(ctx, {
      companyID,
      promptType: PromptType.POLARITY_INTENSITY,
      ruleType: RuleType.COMPLEMENT_PROMPT_1,
    })
    if (priorityFirstError) return [priorityFirstError]

    const [prioritySecondError] = await this.promptRuleDAO.delete(ctx, {
      companyID,
      promptType: PromptType.POLARITY_INTENSITY,
      ruleType: RuleType.COMPLEMENT_PROMPT_2,
    })
    if (prioritySecondError) return [prioritySecondError]

    const ruleTypes = [
      RuleType.EXTRAPOSITIVO,
      RuleType.POSITIVO,
      RuleType.EXTRANEGATIVO,
      RuleType.NEGATIVO,
      RuleType.EXTRAFAVORAVEL,
      RuleType.FAVORAVEL,
      RuleType.EXTRADESFAVORAVEL,
      RuleType.DESFAVORAVEL,
      RuleType.NEUTRO,
    ]

    for (const ruleType of ruleTypes) {
      const [deleteError] = await this.promptRuleDAO.delete(ctx, {
        companyID,
        promptType: PromptType.POLARITY_INTENSITY,
        ruleType,
      })
      if (deleteError) return [deleteError]
    }

    const focusCategories = [FocusCategory.CLIENTE, FocusCategory.CONCORRENTE]
    const dataSourceIDs = [CONSTANTS.SOCIAL_MEDIA_DS_ID, CONSTANTS.PRESS_DS_ID]

    for (const focusCategory of focusCategories) {
      for (const dataSourceID of dataSourceIDs) {
        const [deleteError] =
          await this.promptFocusDAO.deleteByCompanyAndCategoryAndDataSource(
            ctx,
            companyID,
            focusCategory,
            dataSourceID,
          )
        if (deleteError) return [deleteError]
      }
    }

    const termTypes = [
      TermType.PUBLICADOR,
      TermType.VEICULO,
      TermType.TERMOS_PROPRIETARIOS,
    ]

    for (const termType of termTypes) {
      const [deleteError] = await this.promptTermDAO.deleteByCompanyAndType(
        ctx,
        companyID,
        termType,
      )
      if (deleteError) return [deleteError]
    }

    return emptyResult
  }

  async execute(
    ctx: Context,
    input: CreatePromptRulesInput,
  ): PromisedResult<void> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.companyID,
    })
    if (companyError) return [companyError]

    if (input.excludedFavorabilityDataSources !== undefined) {
      const [updateError] = await this.companyDAO.update(ctx, input.companyID, {
        excludedFavorabilityDataSources: input.excludedFavorabilityDataSources,
      })
      if (updateError) {
        this.logger.error(
          ctx,
          'failed to update excluded favorability data sources',
          updateError,
        )
        return [updateError]
      }
    }

    const excludedDataSources =
      input.excludedFavorabilityDataSources ??
      company.excludedFavorabilityDataSources ??
      []

    const initializePromptsUseCase = new InitializeDefaultPromptsUseCase({
      logger: this.logger,
      promptDAO: this.promptDAO,
    })

    const [initError] = await initializePromptsUseCase.execute(ctx, {
      companyID: input.companyID,
    })
    if (initError) {
      this.logger.error(ctx, 'failed to initialize default prompts', initError)
      return [initError]
    }

    const totalRules =
      input.rules.reduce((sum, group) => sum + group.rules.length, 0) +
      (input.globalRules?.length || 0)

    if (totalRules > 300) {
      return [new InvalidInputError('Número máximo de regras excedido (300)')]
    }

    const [cleanError] = await this.cleanExistingData(ctx, input.companyID)
    if (cleanError) return [cleanError]

    const dataSourceIDs = [CONSTANTS.SOCIAL_MEDIA_DS_ID, CONSTANTS.PRESS_DS_ID]
    for (const dataSourceID of dataSourceIDs) {
      const [neutroError] = await this.promptRuleDAO.delete(ctx, {
        companyID: input.companyID,
        promptType: PromptType.POLARITY_INTENSITY,
        ruleType: RuleType.NEUTRO,
        dataSourceID,
      })
      if (neutroError) return [neutroError]
    }

    const currentDate = new Date()
    const rulesToCreate: BaseModel<PromptRule>[] = []
    const termsToCreate: BaseModel<PromptTerm>[] = []
    const focusesToCreate: BaseModel<PromptFocus>[] = []

    const uniqueTermsSet = new Set<string>()

    if (input.globalRules) {
      input.globalRules.forEach((ruleText, index) => {
        rulesToCreate.push({
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
          ruleIndex: index + 1,
          ruleText: ruleText.trim(),
          ruleType: RuleType.GLOBAL,
          startDate: currentDate,
        })

        rulesToCreate.push({
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          dataSourceID: CONSTANTS.PRESS_DS_ID,
          ruleIndex: index + 1,
          ruleText: ruleText.trim(),
          ruleType: RuleType.GLOBAL,
          startDate: currentDate,
        })
      })
    }

    for (const ruleGroup of input.rules) {
      const {
        polarity,
        isGeneral,
        rules,
        dataSourceID,
        publishers,
        channels,
        proprietaryTerms,
      } = ruleGroup

      if (excludedDataSources.includes(dataSourceID)) {
        this.logger.info(
          ctx,
          `Skipping rules for excluded data source ${dataSourceID}`,
        )
        continue
      }

      if (polarity === 'NEUTRO') {
        const validationResult = this.validateRules(rules)
        if (validationResult.error) {
          return [validationResult.error]
        }
        validationResult.validRules.forEach((ruleText, index) => {
          rulesToCreate.push({
            companyID: input.companyID,
            promptType: PromptType.POLARITY_INTENSITY,
            dataSourceID,
            ruleIndex: index + 1,
            ruleText,
            ruleType: RuleType.NEUTRO,
            startDate: currentDate,
          })
        })
        continue
      }

      if (
        polarity === 'COMPLEMENT_PROMPT_1' ||
        polarity === 'COMPLEMENT_PROMPT_2'
      ) {
        const validationResult = this.validateRules(rules)
        if (validationResult.error) {
          return [validationResult.error]
        }
        validationResult.validRules.forEach((ruleText, index) => {
          rulesToCreate.push({
            companyID: input.companyID,
            promptType: PromptType.POLARITY_INTENSITY,
            dataSourceID,
            ruleIndex: index + 1,
            ruleText,
            ruleType:
              polarity === 'COMPLEMENT_PROMPT_1' ?
                RuleType.COMPLEMENT_PROMPT_1
              : RuleType.COMPLEMENT_PROMPT_2,
            startDate: currentDate,
          })
        })
        continue
      }

      const ruleType = this.mapToRuleType(polarity, isGeneral)
      const termCategory = this.mapToTermCategory(polarity)

      const validationResult = this.validateRules(rules)
      if (validationResult.error) {
        return [validationResult.error]
      }

      validationResult.validRules.forEach((ruleText, index) => {
        rulesToCreate.push({
          companyID: input.companyID,
          promptType: PromptType.POLARITY_INTENSITY,
          dataSourceID,
          ruleIndex: index + 1,
          ruleText,
          ruleType,
          startDate: currentDate,
        })
      })

      if (publishers && dataSourceID === 1) {
        publishers.forEach((publisher) => {
          const termKey = `${input.companyID}-${TermType.PUBLICADOR}-${publisher}-${termCategory}-${dataSourceID}`
          if (!uniqueTermsSet.has(termKey)) {
            uniqueTermsSet.add(termKey)
            termsToCreate.push({
              companyID: input.companyID,
              termType: TermType.PUBLICADOR,
              term: publisher,
              termCategory,
              dataSourceID,
            })
          }
        })
      }

      if (channels && dataSourceID === 2) {
        channels.forEach((channel) => {
          const termKey = `${input.companyID}-${TermType.VEICULO}-${channel}-${termCategory}-${dataSourceID}`
          if (!uniqueTermsSet.has(termKey)) {
            uniqueTermsSet.add(termKey)
            termsToCreate.push({
              companyID: input.companyID,
              termType: TermType.VEICULO,
              term: channel,
              termCategory,
              dataSourceID,
            })
          }
        })
      }

      if (proprietaryTerms) {
        proprietaryTerms.forEach((term) => {
          const termKey = `${input.companyID}-${TermType.TERMOS_PROPRIETARIOS}-${term}-${termCategory}-${dataSourceID}`
          if (!uniqueTermsSet.has(termKey)) {
            uniqueTermsSet.add(termKey)
            termsToCreate.push({
              companyID: input.companyID,
              termType: TermType.TERMOS_PROPRIETARIOS,
              term,
              termCategory,
              dataSourceID,
            })
          }
        })
      }
    }

    if (input.socialClientFocus) {
      await this.promptFocusDAO.deleteByCompanyAndCategoryAndDataSource(
        ctx,
        input.companyID,
        FocusCategory.CLIENTE,
        CONSTANTS.SOCIAL_MEDIA_DS_ID,
      )

      input.socialClientFocus.forEach((focus) => {
        focusesToCreate.push({
          companyID: input.companyID,
          focus,
          focusCategory: FocusCategory.CLIENTE,
          dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
        })
      })
    }

    if (input.socialCompetitorFocus) {
      await this.promptFocusDAO.deleteByCompanyAndCategoryAndDataSource(
        ctx,
        input.companyID,
        FocusCategory.CONCORRENTE,
        CONSTANTS.SOCIAL_MEDIA_DS_ID,
      )

      input.socialCompetitorFocus.forEach((focus) => {
        focusesToCreate.push({
          companyID: input.companyID,
          focus,
          focusCategory: FocusCategory.CONCORRENTE,
          dataSourceID: CONSTANTS.SOCIAL_MEDIA_DS_ID,
        })
      })
    }

    if (input.pressClientFocus) {
      await this.promptFocusDAO.deleteByCompanyAndCategoryAndDataSource(
        ctx,
        input.companyID,
        FocusCategory.CLIENTE,
        CONSTANTS.PRESS_DS_ID,
      )

      input.pressClientFocus.forEach((focus) => {
        focusesToCreate.push({
          companyID: input.companyID,
          focus,
          focusCategory: FocusCategory.CLIENTE,
          dataSourceID: CONSTANTS.PRESS_DS_ID,
        })
      })
    }

    if (input.pressCompetitorFocus) {
      await this.promptFocusDAO.deleteByCompanyAndCategoryAndDataSource(
        ctx,
        input.companyID,
        FocusCategory.CONCORRENTE,
        CONSTANTS.PRESS_DS_ID,
      )

      input.pressCompetitorFocus.forEach((focus) => {
        focusesToCreate.push({
          companyID: input.companyID,
          focus,
          focusCategory: FocusCategory.CONCORRENTE,
          dataSourceID: CONSTANTS.PRESS_DS_ID,
        })
      })
    }

    for (const rule of rulesToCreate) {
      const [createError] = await this.promptRuleDAO.save(ctx, rule)
      if (createError) return [createError]
    }

    if (termsToCreate.length > 0) {
      const [saveTermsError] = await this.promptTermDAO.saveMany(
        ctx,
        termsToCreate,
      )
      if (saveTermsError) {
        this.logger.error(ctx, 'failed to create new terms', saveTermsError)
        return [saveTermsError]
      }
    }

    if (focusesToCreate.length > 0) {
      const [saveFocusError] = await this.promptFocusDAO.saveMany(
        ctx,
        focusesToCreate,
      )
      if (saveFocusError) {
        this.logger.error(ctx, 'failed to create focus items', saveFocusError)
        return [saveFocusError]
      }
    }

    return emptyResult
  }

  private validateRules(rules: string[]): {
    validRules: string[]
    error?: InvalidInputError
  } {
    const validRules: string[] = []

    for (const rule of rules) {
      const trimmedRule = rule.trim()

      if (trimmedRule.length === 0) continue

      if (trimmedRule.length > 2000) {
        return {
          validRules: [],
          error: new InvalidInputError(
            'Regra muito longa (máximo 2000 caracteres)',
          ),
        }
      }

      validRules.push(trimmedRule)
    }

    return { validRules }
  }

  private mapToRuleType(polarity: string, isGeneral: boolean): RuleType {
    if (polarity === 'NEUTRO') return RuleType.NEUTRO
    if (polarity === 'COMPLEMENT_PROMPT_1') return RuleType.COMPLEMENT_PROMPT_1
    if (polarity === 'COMPLEMENT_PROMPT_2') return RuleType.COMPLEMENT_PROMPT_2

    if (isGeneral) {
      switch (polarity) {
        case 'POSITIVO':
          return RuleType.EXTRAPOSITIVO
        case 'NEGATIVO':
          return RuleType.EXTRANEGATIVO
        case 'FAVORAVEL':
          return RuleType.EXTRAFAVORAVEL
        case 'DESFAVORAVEL':
          return RuleType.EXTRADESFAVORAVEL
        case 'POSITIVO_FAVORAVEL':
          return RuleType.EXTRAFAVORAVEL
        case 'NEGATIVO_DESFAVORAVEL':
          return RuleType.EXTRADESFAVORAVEL
        default:
          throw new Error(`Invalid polarity: ${polarity}`)
      }
    } else {
      switch (polarity) {
        case 'POSITIVO':
          return RuleType.POSITIVO
        case 'NEGATIVO':
          return RuleType.NEGATIVO
        case 'FAVORAVEL':
          return RuleType.FAVORAVEL
        case 'DESFAVORAVEL':
          return RuleType.DESFAVORAVEL
        case 'POSITIVO_FAVORAVEL':
          return RuleType.FAVORAVEL
        case 'NEGATIVO_DESFAVORAVEL':
          return RuleType.DESFAVORAVEL
        default:
          throw new Error(`Invalid polarity: ${polarity}`)
      }
    }
  }

  private mapToTermCategory(polarity: string): TermCategory {
    switch (polarity) {
      case 'POSITIVO':
        return TermCategory.POSITIVO
      case 'NEGATIVO':
        return TermCategory.NEGATIVO
      case 'FAVORAVEL':
        return TermCategory.FAVORAVEL
      case 'DESFAVORAVEL':
        return TermCategory.DESFAVORAVEL
      case 'POSITIVO_FAVORAVEL':
        return TermCategory.POSITIVO_FAVORAVEL
      case 'NEGATIVO_DESFAVORAVEL':
        return TermCategory.NEGATIVO_DESFAVORAVEL
      case 'COMPLEMENT_PROMPT_1':
      case 'COMPLEMENT_PROMPT_2':
        throw new Error(
          `Priority rules don't have term categories: ${polarity}`,
        )
      default:
        throw new Error(`Invalid polarity: ${polarity}`)
    }
  }
}
