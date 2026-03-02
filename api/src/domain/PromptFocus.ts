import { BaseModel, Context, PromisedResult } from '@/domain'

export enum FocusCategory {
  CLIENTE = 'CLIENTE',
  CONCORRENTE = 'CONCORRENTE',
}

export type PromptFocus = {
  companyID: string
  focus: string
  focusCategory: FocusCategory
  dataSourceID: number
}

export interface PromptFocusDAO {
  saveMany(
    ctx: Context,
    focuses: BaseModel<PromptFocus>[],
  ): PromisedResult<void>
  fetchByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<PromptFocus[]>
  deleteByCompanyAndCategory(
    ctx: Context,
    companyID: string,
    focusCategory?: FocusCategory,
  ): PromisedResult<void>
  deleteByCompanyAndCategoryAndDataSource(
    ctx: Context,
    companyID: string,
    focusCategory: FocusCategory,
    dataSourceID: number,
  ): PromisedResult<void>
}
