import {
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
} from '@/domain'

import { DeletableDAO, FindableDAO } from './common'

import { Brand } from './Brand'
import { ThemeGroup } from './ThemeGroup'

export type Theme = {
  id: string
  value: string
  terms?: string
  isStrictDeterministic?: boolean
  detectionPremises?: string
  nonDetectionPremises?: string
  internalID: number
  companyInternalID: number
  brandInternalID: number
  themeGroupInternalID: number
  fatherInternalID?: number
  startDate: Date
  endDate?: Date
  brand?: Brand
  group?: ThemeGroup
  father?: Theme
}

export type UpdateThemeInput = {
  themeID: string
  brandID?: string
  brandIDs?: string[]
  isActive?: boolean
  themeGroupInternalID?: number
  value?: string
  terms?: string
  isStrictDeterministic?: boolean
  detectionPremises?: string
  nonDetectionPremises?: string
}

export interface ThemeDAO extends FindableDAO<Theme>, DeletableDAO {
  save(ctx: Context, input: BaseModel<Theme>): PromisedResult<void>
  fetchOne(ctx: Context, id: string): PromisedResult<Theme>
  fetchMany(
    ctx: Context,
    filter: Filter<Theme>,
    paginator?: Paginator<Theme>,
  ): PromisedResult<Paginated<Theme>>
  update(ctx: Context, input: UpdateThemeInput): PromisedResult<void>
}
