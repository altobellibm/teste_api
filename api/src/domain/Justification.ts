import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from './shared'

export enum PromptTypeEnum {
  POLARITY = 'POLARITY',
  INTENSITY = 'INTENSITY',
  THEMES = 'THEMES',
  GROUPTHEMES = 'GROUPTHEMES',
  ROLE = 'ROLE',
  POLARITY_INTENSITY = 'POLARITY_INTENSITY',
  KEY_MESSAGE = 'KEY_MESSAGE',
}

export type Justification = {
  companyInternalID: number
  postID: string
  promptType: PromptTypeEnum
  justification: string
}

export interface JustificationDAO {
  save(
    ctx: Context,
    model: BaseModel<Justification>,
  ): PromisedResult<Justification>
  fetchOne(
    ctx: Context,
    filter: Filter<Justification>,
  ): PromisedResult<Justification>
  fetchMany(
    ctx: Context,
    filter: Filter<Justification>,
    paginator?: Paginator<Justification>,
  ): PromisedResult<Paginated<Justification>>
  delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
    promptType: PromptTypeEnum,
  ): PromisedResult<void>
  update(
    ctx: Context,
    model: Partial<Justification> & {
      companyInternalID: number
      postID: string
      promptType: PromptTypeEnum
    },
  ): PromisedResult<Justification>
}
