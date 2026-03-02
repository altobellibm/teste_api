import { DataSource, EntityManager } from 'typeorm'

import { Injectable } from '@nestjs/common'

import { Context } from '@/domain'

import { TRANSACTION_KEY } from './utils'

@Injectable()
export class TransactionalExecutor {
  constructor(private readonly dataSource: DataSource) {}

  async exec<T>(
    ctx: Context,
    func: (transactionalContext: Context) => Promise<T>,
  ): Promise<T> {
    if (ctx.has(TRANSACTION_KEY)) return func(ctx)
    return this.dataSource.transaction(
      'READ UNCOMMITTED',
      async (entityManager: EntityManager): Promise<T> => {
        const transactionalContext = ctx.add(TRANSACTION_KEY, entityManager)
        return func(transactionalContext)
      },
    )
  }
}
