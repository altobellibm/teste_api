import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'

export enum PromptType {
  THEMES = 'THEMES',
  GROUPTHEMES = 'GROUPTHEMES',
  ROLE = 'ROLE',
  POLARITY_INTENSITY = 'POLARITY_INTENSITY',
}

export enum RuleType {
  FAVORAVEL = 'FAVORAVEL',
  POSITIVO = 'POSITIVO',
  NEGATIVO = 'NEGATIVO',
  DESFAVORAVEL = 'DESFAVORAVEL',
  THEMES = 'THEMES',
  GROUPTHEMES = 'GROUPTHEMES',
  PROTAGONISTA = 'PROTAGONISTA',
  CITACAO = 'CITACAO',
  COADJUVANTE = 'COADJUVANTE',
  EXTRAPOSITIVO = 'EXTRAPOSITIVO',
  EXTRANEGATIVO = 'EXTRANEGATIVO',
  EXTRAFAVORAVEL = 'EXTRAFAVORAVEL',
  EXTRADESFAVORAVEL = 'EXTRADESFAVORAVEL',
  GLOBAL = 'GLOBAL',
  NEUTRO = 'NEUTRO',
  COMPLEMENT_PROMPT_1 = 'COMPLEMENT_PROMPT_1',
  COMPLEMENT_PROMPT_2 = 'COMPLEMENT_PROMPT_2',
}

export const DATA_SOURCE_IDS = {
  SOCIAL_MEDIA: 1,
  PRESS: 2,
} as const

export type PromptRule = {
  companyID: string
  promptType: PromptType
  dataSourceID: number
  ruleIndex: number
  ruleText: string
  ruleType: RuleType
  startDate: Date
  endDate?: Date
}

export interface PromptRuleDAO {
  save(ctx: Context, rule: BaseModel<PromptRule>): PromisedResult<PromptRule>
  fetchOne(ctx: Context, filter: Filter<PromptRule>): PromisedResult<PromptRule>
  fetchMany(
    ctx: Context,
    filter: Filter<PromptRule>,
    paginator?: Paginator<PromptRule>,
  ): PromisedResult<Paginated<PromptRule>>
  delete(ctx: Context, filter: Filter<PromptRule>): PromisedResult<void>
}
