import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'

import { getEntityManager, parseErrorType } from '@/infra/modules/sql'

import { asyncResult, Context, Res } from '@/domain'
import { DPostDAO } from '@/domain/DPost'

import { DPostEntity } from './DPost.entity'

@Injectable()
export class DPostRepository implements DPostDAO {
  constructor(private readonly dataSource: DataSource) {}

  async search(
    ctx: Context,
    companyInternalID: number,
    search?: string,
  ): Promise<Res<{ text: string; value: string }[]>> {
    return this.searchProfiles(ctx, companyInternalID, search, 100000)
  }

  async searchMultipleCompanies(
    ctx: Context,
    companyInternalIDs: number[],
    search?: string,
  ): Promise<Res<{ text: string; value: string }[]>> {
    return this.searchProfilesMultipleCompanies(
      ctx,
      companyInternalIDs,
      search,
      1000,
    )
  }

  async searchProfiles(
    ctx: Context,
    companyInternalID: number,
    search?: string,
    size: number = 100000,
  ): Promise<Res<{ text: string; value: string }[]>> {
    return this.searchProfilesMultipleCompanies(
      ctx,
      [companyInternalID],
      search,
      size,
    )
  }

  async searchProfilesMultipleCompanies(
    ctx: Context,
    companyInternalIDs: number[],
    search?: string,
    size: number = 100000,
  ): Promise<Res<{ text: string; value: string }[]>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      DPostEntity,
    )

    let queryBuilder = repository
      .createQueryBuilder('dpost')
      .select('DISTINCT UPPER(dpost.nome)', 'name')
      .where('dpost.idempresa IN (:...companyInternalIDs)', {
        companyInternalIDs,
      })
      .andWhere('dpost.nome IS NOT NULL')
      .andWhere('dpost.nome != :empty', { empty: '' })

    if (search?.trim()) {
      queryBuilder = queryBuilder.andWhere(
        'UPPER(dpost.nome) LIKE UPPER(:search)',
        { search: `%${search.trim()}%` },
      )
    }

    queryBuilder = queryBuilder.orderBy('UPPER(dpost.nome)', 'ASC').limit(size)

    const [error, results] = await asyncResult(queryBuilder.getRawMany())
    if (error) return [parseErrorType(error)]

    const seen = new Set<string>()
    const profiles = results
      .map((result) => ({
        text: result.name,
        value: result.name,
      }))
      .filter((profile) => {
        if (seen.has(profile.value)) return false
        seen.add(profile.value)
        return true
      })

    return [undefined, profiles]
  }
}
