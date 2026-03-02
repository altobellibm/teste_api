import { User } from '@/domain/User'
import { Context, Filter, PromisedResult } from './shared'

export const SessionCtxKey = '_ctx_session_key_'

export type Session = {
  id: string
  user: User
  userID: string
  createdAt: Date
  expiredAt?: Date
}

export interface SessionDAO {
  create(ctx: Context, input: Session): PromisedResult<Session>
  delete(ctx: Context, ids: string[]): PromisedResult<void>
  fetchOne(ctx: Context, filter: Filter<Session>): PromisedResult<Session>
  fetchMany(ctx: Context, filter: Filter<Session>): PromisedResult<Session[]>
}
