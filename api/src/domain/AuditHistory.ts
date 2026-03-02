import { Context, Filter, PromisedResult } from './shared'

export type AuditHistory = {
  id?: number
  tuuid?: string
  entityType: string
  entityPK: Record<string, any>
  entityTextId?: string | null
  action: string
  changedAt: Date
  changedBy?: string | null
  changedByUsername?: string | null
  changedFields?: string[] | null
  diff?: Record<string, { old: any; new: any }> | null
  version?: number
}

export interface AuditHistoryDAO {
  fetch(
    ctx: Context,
    filter: Filter<AuditHistory>,
  ): PromisedResult<AuditHistory[]>
}
