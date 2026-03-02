import { Context, Filter, PromisedResult, asyncResult } from '@/domain'
import { AuditHistory, AuditHistoryDAO } from '@/domain/AuditHistory'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { parseErrorType } from '../../shared'
import { getEntityManager } from '../../utils'
import { AuditHistoryEntity } from './AuditHistory.entity'

@Injectable()
export class AuditHistoryRepository implements AuditHistoryDAO {
  constructor(private readonly dataSource: DataSource) {}

  async fetch(
    ctx: Context,
    filter: Filter<AuditHistory>,
  ): PromisedResult<AuditHistory[]> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      AuditHistoryEntity,
    )

    const queryBuilder = repository.createQueryBuilder('audit')

    if (filter.entityType) {
      if (typeof filter.entityType === 'object' && 'In' in filter.entityType) {
        queryBuilder.andWhere('audit.entityType IN (:...entityTypes)', {
          entityTypes: filter.entityType.In,
        })
      } else {
        queryBuilder.andWhere('audit.entityType = :entityType', {
          entityType: filter.entityType,
        })
      }
    }

    if (filter.entityPK) {
      const conditions: string[] = []
      const parameters: Record<string, any> = {}

      Object.entries(filter.entityPK).forEach(([key, value], index) => {
        const paramKey = `entityPKValue${index}`
        conditions.push(
          `audit.entityPK ->> :entityPKKey${index} = :${paramKey}`,
        )
        parameters[`entityPKKey${index}`] = key
        parameters[paramKey] = value
      })

      if (conditions.length > 0) {
        queryBuilder.andWhere(`(${conditions.join(' AND ')})`, parameters)
      }
    }

    if (filter.action) {
      queryBuilder.andWhere('audit.action = :action', {
        action: filter.action,
      })
    }

    if (filter.changedBy) {
      queryBuilder.andWhere('audit.changedBy = :changedBy', {
        changedBy: filter.changedBy,
      })
    }

    queryBuilder.orderBy('audit.changedAt', 'DESC')

    const [error, entities] = await asyncResult(queryBuilder.getMany())

    if (error) return [parseErrorType(error)]

    return [undefined, entities.map((entity) => entity.toModel())]
  }
}
