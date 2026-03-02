import { DataSource, EntityManager } from 'typeorm'

import { ApplicationError } from '@/logic/shared'

import { Context, Result } from '@/domain'

export const TRANSACTION_KEY = '_ctx_current_tx_'

export async function runInTransaction<T>(
  ctx: Context,
  dataSource: DataSource,
  func: (txCtx: Context) => Promise<T>,
): Promise<T> {
  if (ctx.has(TRANSACTION_KEY)) return func(ctx)
  return dataSource.transaction(
    async (entityManager: EntityManager): Promise<T> => {
      const txCtx = ctx.add(TRANSACTION_KEY, entityManager)
      return func(txCtx)
    },
  )
}

export function getEntityManager(ctx: Context, ds: DataSource): EntityManager {
  if (!ctx.has(TRANSACTION_KEY)) {
    return ds.createEntityManager()
  }
  const emResult: Result<EntityManager> =
    ctx.value<EntityManager>(TRANSACTION_KEY)
  if (!emResult.hasValue)
    throw new ApplicationError('Erro ao recuperar transação')
  return emResult.value
}

export async function setDbSessionUser(
  entityManager: EntityManager,
  ctx: Context,
): Promise<void> {
  try {
    const userId = ctx?.session.userID ?? null
    const userName = ctx?.session.user?.name ?? null
    if (userId || userName) {
      await entityManager.query(
        `SELECT set_config('app.current_user_id', $1, true), set_config('app.current_user_name', $2, true)`,
        [userId, userName],
      )
    }
  } catch (e) {
    console.error('Error setting DB session user:', e)
  }
}
