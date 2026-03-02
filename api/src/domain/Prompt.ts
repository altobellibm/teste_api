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

export type Prompt = {
  promptID: number
  companyID: string
  promptType: PromptType
  dataSourceID: number
  temperature: number
  header: string
  outputTemplate: string
  extraHeader?: string
  systemMessage?: string
}

export interface PromptDAO {
  save(ctx: Context, model: BaseModel<Prompt>): PromisedResult<Prompt>
  saveMany(ctx: Context, models: BaseModel<Prompt>[]): PromisedResult<void>
  saveDefaultPrompts(ctx: Context, companyID: string): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: Filter<Prompt>,
    paginator?: Paginator<Prompt>,
  ): PromisedResult<Paginated<Prompt>>
  fetchByCompanyID(ctx: Context, companyID: string): PromisedResult<Prompt[]>
  existsByCompanyID(ctx: Context, companyID: string): PromisedResult<boolean>
}
