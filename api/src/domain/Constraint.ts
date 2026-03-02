import { DeletableDAO, FindableDAO } from './common'

import { BaseModel, Paginated } from './shared/Base'
import { Context } from './shared/Context'
import { Paginator } from './shared/Paginator'
import { PromisedResult } from './shared/Result'

export enum ConstraintOperation {
  Keep = 'MANTER',
  Remove = 'REMOVER',
  Update = 'ATUALIZAR',
  Ponder = 'PONDERAR',
}

export function getConstraint(value: string): ConstraintOperation | undefined {
  const entries = Object.entries(ConstraintOperation) as [string, string][]
  for (const [key, val] of entries) {
    if (val === value)
      return ConstraintOperation[key as keyof typeof ConstraintOperation]
  }
  return undefined
}

export type Constraint = {
  id: string
  internalID: number
  companyInternalID: number
  predicate: string
  operation: ConstraintOperation
  operationValue?: string
  startDate: Date
  endDate?: Date
  pj: boolean
  scoreCena: boolean
  variations?: string | null
}

export type ConstraintFilter = Partial<Omit<Constraint, 'endDate'>> & {
  endDate?: Date | null
}

export interface ConstraintDAO extends FindableDAO<Constraint>, DeletableDAO {
  save(ctx: Context, input: BaseModel<Constraint>): PromisedResult<void>
  fetchMany(
    ctx: Context,
    filter: ConstraintFilter,
    paginator?: Paginator<Constraint>,
  ): PromisedResult<Paginated<Constraint>>
  fetchOne(ctx: Context, id: string): PromisedResult<Constraint>
  update(ctx: Context, input: BaseModel<Constraint>): PromisedResult<void>
  toggle(
    ctx: Context,
    id: string,
    companyInternalID: number,
    isActive: boolean,
  ): PromisedResult<void>
}
