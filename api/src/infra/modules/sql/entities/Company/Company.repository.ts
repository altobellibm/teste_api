import { DataSource, FindManyOptions, Repository } from 'typeorm'

import { Injectable } from '@nestjs/common'

import {
  getEntityManager,
  parseErrorType,
  parseTypeORMError,
  TypeOrmFilterAdapter,
} from '@/infra/modules/sql'

import {
  asyncResult,
  BaseModel,
  Context,
  Filter,
  Paginated,
  Paginator,
  PromisedResult,
  Result,
} from '@/domain'
import { Company, CompanyCounts, CompanyDAO } from '@/domain/Company'

import { emptyPage, emptyPagination, Str } from '@/domain/shared'
import { filledPage } from '../BaseEntity'
import { CompanyCountsDTO } from './Company.dtos'
import { CompanyEntity } from './Company.entity'
import { CompanyCompetitorEntity } from './CompanyCompetitor.entity'

@Injectable()
export class CompanyRepository implements CompanyDAO {
  constructor(private readonly dataSource: DataSource) {}

  async save(
    ctx: Context,
    company: BaseModel<Company>,
  ): PromisedResult<Company> {
    const repo: Repository<Company> = getEntityManager(
      ctx,
      this.dataSource,
    ).getRepository<Company>(CompanyEntity)
    const [insertError, insertedCompany] = await asyncResult(repo.save(company))
    if (insertError) return [parseErrorType(insertError)]
    return [undefined, insertedCompany]
  }

  async insertCompetitor(
    ctx: Context,
    input: BaseModel<Company>,
  ): PromisedResult<Company> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [insertError, result] = await asyncResult(
      entityManager.query<CompanyEntity>(
        'SELECT public.inserirconcorrente($1, $2, $3, $4, $5, $6, $7)',
        [
          input.owner?.internalID,
          input.name,
          input.id,
          input.keywords,
          input.isGovernmental,
          input.reportLogoID,
          input.systemLogoID,
        ],
      ),
    )
    if (insertError) return [parseErrorType(insertError)]

    const companyData: { inserirconcorrente: string } = result[0]

    const [
      internalID,
      name,
      hasCompetitors,
      id,
      keywords,
      isGovernmental,
      systemLogoID,
      reportLogoID,
    ] = companyData.inserirconcorrente.split(',')

    const company = new CompanyEntity(
      Number(internalID.replace('(', '')),
      name,
      Str.from(hasCompetitors).bool,
      id,
      keywords,
      Str.from(isGovernmental).bool,
      systemLogoID,
      reportLogoID.replace(')', ''),
    )
    return [undefined, company.model]
  }

  async fetchOne(
    ctx: Context,
    filter: Filter<Company>,
  ): PromisedResult<Company> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const repository: Repository<Company> =
      entityManager.getRepository<Company>(CompanyEntity)

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter)

    const [error, company] = await asyncResult(
      repository.findOneOrFail({ where: adaptedFilter }),
    )
    if (error) return [parseErrorType(error)]

    const output: Company = { ...company }

    const [companyCompetitorError, mother] = await asyncResult(
      entityManager.getRepository(CompanyCompetitorEntity).findOneBy({
        competitorInternalID: company.internalID,
      }),
    )
    if (companyCompetitorError) return [parseErrorType(companyCompetitorError)]
    if (mother) {
      output.owner = mother.company
    }
    return [undefined, output]
  }

  async fetchMany(
    ctx: Context,
    filter: Filter<Company>,
    paginator?: Paginator<Company>,
    motherInternalID?: number,
  ): PromisedResult<Paginated<Company>> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyEntity,
    )

    const adaptedFilter = TypeOrmFilterAdapter.adapt(filter) ?? {}
    if (motherInternalID) {
      adaptedFilter['companyCompetitors'] = {
        companyInternalID: motherInternalID,
      }
    }

    const [countError, total] = await asyncResult(
      repository.count({ where: adaptedFilter }),
    )

    if (countError) return [parseErrorType(countError)]
    if (!total) return emptyPagination

    const findOperation: FindManyOptions<CompanyEntity> = {
      where: adaptedFilter,
      take: paginator?.limit,
      skip: motherInternalID === undefined ? paginator?.offset : 0,
      order: paginator?.order,
      relations: {
        companyOwner: true,
        companyCompetitors: true,
      },
    }

    const [error, entities] = await asyncResult(repository.find(findOperation))
    if (error) return [parseErrorType(error)]
    if (!entities.length) return emptyPage(total)

    let companiesToReturn: CompanyEntity[] = entities
    let totalToReturn: number = total
    if (motherInternalID) {
      const allCompetitors =
        entities[0].companyCompetitors?.map((entity) => entity.competitor) ?? []

      if (paginator?.order) {
        const [field, direction] = Object.entries(paginator.order)[0]

        allCompetitors.sort((a, b) => {
          const valA = a[field as keyof CompanyEntity]
          const valB = b[field as keyof CompanyEntity]

          if (typeof valA === 'string' && typeof valB === 'string') {
            return direction === 'ASC' ?
                valA.localeCompare(valB)
              : valB.localeCompare(valA)
          }
          return 0
        })
      }

      totalToReturn = allCompetitors.length
      const start = paginator?.offset || 0
      const end = paginator?.limit ? start + paginator.limit : 10
      companiesToReturn = allCompetitors.slice(start, end)
    }

    return filledPage(totalToReturn, companiesToReturn)
  }

  async fetchCounts(ctx: Context, id: string): PromisedResult<CompanyCounts> {
    const entityManager = getEntityManager(ctx, this.dataSource)
    const [error, counts] = await asyncResult(
      entityManager.query(`SELECT * FROM control.company_counts($1)`, [id]),
    )
    if (error) return [parseErrorType(error)]
    return [undefined, CompanyCountsDTO.model(counts[0])]
  }

  async find(ctx: Context, id: string): Promise<Result<Company>> {
    try {
      const repo: Repository<Company> = getEntityManager(
        ctx,
        this.dataSource,
      ).getRepository<Company>(CompanyEntity)
      const company: Company | null = await repo.findOneBy({ id })
      if (!company) {
        return Result.empty()
      }
      return Result.from(company)
    } catch (error) {
      return parseTypeORMError(error as Error)
    }
  }

  async update(
    ctx: Context,
    id: string,
    input: Partial<Company>,
  ): PromisedResult<Company> {
    const repository = getEntityManager(ctx, this.dataSource).getRepository(
      CompanyEntity,
    )

    const queryBuilder = repository.createQueryBuilder()
    const [updateError] = await asyncResult(
      queryBuilder
        .update(CompanyEntity)
        .set(input)
        .where('tuuid = :id', { id })
        .execute(),
    )
    if (updateError) return [parseErrorType(updateError)]

    const [fetchError, updatedCompany] = await this.fetchOne(ctx, { id })
    if (fetchError) return [fetchError]

    return [undefined, updatedCompany]
  }

  async fetchCompetitors(
    ctx: Context,
    companyInternalID: number,
  ): PromisedResult<Company[]> {
    const entityManager = getEntityManager(ctx, this.dataSource)

    const [error, competitorEntities] = await asyncResult(
      entityManager.getRepository(CompanyCompetitorEntity).find({
        where: { companyInternalID },
        relations: { competitor: true },
      }),
    )

    if (error) return [parseErrorType(error)]

    const competitors = competitorEntities.map(
      (entity) => entity.competitor.model,
    )
    return [undefined, competitors]
  }
}
