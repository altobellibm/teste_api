import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import { Errors } from '@shared/errors'
import {
  BrandResponse,
  CreateBrandRequest,
  Paged,
  SearchResponse,
  UpdateBrandRequest,
} from '@shared/models'

import { CreateBrandUseCase } from '@/logic'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import {
  Context,
  Filter,
  InvalidImageError,
  Paginator,
  ResourceNotFoundError,
} from '@/domain'
import { BlobDAO } from '@/domain/BlobContent'
import { Brand, BrandDAO } from '@/domain/Brand'
import { Company, CompanyDAO } from '@/domain/Company'
import { Logger } from '@/domain/shared/Logger'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { UpdateBrandUseCase } from '@/logic/brand/UpdateBrand.usecase'

export type SearchInput = {
  companyID: string
  name: string
  paginator: Paginator<Brand>
  includeCompetitors?: boolean
}

@Injectable()
export class BrandsService {
  constructor(
    private readonly transactionExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyRepository: CompanyDAO,
    @Inject(InjectionKeys.BrandDAO)
    private readonly brandRepository: BrandDAO,
    @Inject(InjectionKeys.BlobDAO)
    private readonly blobRepository: BlobDAO,
  ) {}

  async createBrand(
    ctx: Context,
    request: CreateBrandRequest,
  ): Promise<BrandResponse> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<BrandResponse> => {
        const useCase = new CreateBrandUseCase({
          idGenerator: this.idGenerator,
          companyDAO: this.companyRepository,
          brandDAO: this.brandRepository,
          blobDAO: this.blobRepository,
        })
        const [error, brand] = await useCase.execute(txCtx, {
          ...request,
        })
        if (error) {
          this.logger.error(txCtx, 'ocorreu um erro ao salvar a marca', error)
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException()
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          throw new InternalServerErrorException()
        }
        return {
          id: brand.id,
          name: brand.name,
          systemLogo: brand.systemLogoID,
          reportLogo: brand.reportLogoID,
        }
      },
    )
  }

  async update(
    ctx: Context,
    id: string,
    request: UpdateBrandRequest,
  ): Promise<BrandResponse> {
    return this.transactionExecutor.exec<BrandResponse>(
      ctx,
      async (txCtx: Context): Promise<BrandResponse> => {
        const useCase = new UpdateBrandUseCase({
          blobDAO: this.blobRepository,
          brandDAO: this.brandRepository,
          companyDAO: this.companyRepository,
          idGenerator: this.idGenerator,
        })

        const [error, updatedBrand] = await useCase.execute(txCtx, {
          id,
          ...request,
        })

        if (error) {
          this.logger.error(
            txCtx,
            `Falha ao atualizar marca com ID: ${id}`,
            error,
          )
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException(error.message)
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          throw new InternalServerErrorException()
        }

        return {
          id: updatedBrand.id,
          name: updatedBrand.name,
          systemLogo: updatedBrand.systemLogoID,
          reportLogo: updatedBrand.reportLogoID,
        }
      },
    )
  }

  async list(
    ctx: Context,
    companyID: string,
    paginator: Paginator<Brand>,
  ): Promise<Paged<BrandResponse>> {
    const companyResult = await this.companyRepository.find(ctx, companyID)
    if (companyResult.isErrored) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar a empresa ${companyID}`,
        companyResult,
      )
      throw new InternalServerErrorException(
        `Ocorreu um erro ao buscar a empresa ${companyID}`,
      )
    }

    if (!companyResult.hasValue) {
      throw new NotFoundException('Empresa não existe')
    }
    const [error, paginatedBrands] = await this.brandRepository.fetchMany(
      ctx,
      {
        companyInternalID: companyResult.value.internalID,
      },
      { ...paginator, order: { ...paginator.order, name: 'ASC' } },
    )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao listar as marcas da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException('Ocorreu um erro ao as marcas')
    }
    const [total, brands] = paginatedBrands
    const elements = brands.map(
      (brand: Brand): BrandResponse => ({
        id: brand.id,
        name: brand.name,
        systemLogo: brand.systemLogoID,
        reportLogo: brand.reportLogoID,
      }),
    )
    return {
      elements,
      total,
      pages: Math.ceil(total / paginator.limit),
    } as Paged<BrandResponse>
  }

  async searchBrands(
    ctx: Context,
    input: SearchInput,
  ): Promise<SearchResponse[]> {
    const { companyID, name, paginator, includeCompetitors = false } = input
    const [companyError, company] = await this.companyRepository.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar a empresa ${companyID}`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    let competingCompanies: Company[] = []

    if (includeCompetitors) {
      const [competingCompaniesError, fetchedCompetitors] =
        await this.companyRepository.fetchCompetitors(ctx, company.internalID)
      if (competingCompaniesError) {
        this.logger.error(
          ctx,
          `ocorreu um erro ao buscar as empresas concorrentes da empresa ${companyID}`,
          competingCompaniesError,
        )
        if (Errors.matchError(competingCompaniesError, ResourceNotFoundError)) {
          throw new NotFoundException()
        }
        throw new InternalServerErrorException()
      }
      competingCompanies = fetchedCompetitors
    }

    const filter: Filter<Brand> = {
      companyInternalID:
        competingCompanies.length > 0 ?
          {
            In: [
              company.internalID,
              ...competingCompanies.map((c) => c.internalID),
            ],
          }
        : company.internalID,
    }

    if (input.name?.trim().length) {
      filter.name = {
        Like: `%${name}%`,
      }
    }

    const [error, paginatedBrands] = await this.brandRepository.fetchMany(
      ctx,
      filter,
      {
        limit: paginator.limit,
        offset: 0,
        order: {
          ...paginator.order,
          name: 'ASC',
        },
      },
    )
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar as marcas da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException(
        'erro desconhecido ao buscar as marcas',
      )
    }
    const [, brands] = paginatedBrands

    const mainCompanyBrands: SearchResponse[] = []
    const competitorBrands: SearchResponse[] = []

    brands.forEach((brand: Brand) => {
      const searchResponse: SearchResponse = {
        text:
          brand.companyInternalID === company.internalID ?
            brand.name
          : `${brand.name} (C)`,
        value: brand.id,
      }

      if (brand.companyInternalID === company.internalID) {
        mainCompanyBrands.push(searchResponse)
      } else {
        competitorBrands.push(searchResponse)
      }
    })

    mainCompanyBrands.sort((a, b) => a.text.localeCompare(b.text))
    competitorBrands.sort((a, b) => a.text.localeCompare(b.text))
    return [...mainCompanyBrands, ...competitorBrands]
  }

  async delete(ctx: Context, id: string): Promise<void> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const [fetchBrandError, brand] = await this.brandRepository.fetchOne(
          txCtx,
          { id },
        )
        if (fetchBrandError) {
          this.logger.error(
            txCtx,
            `ocorreu um erro ao carregar a marca ${id}`,
            fetchBrandError,
          )
          throw new InternalServerErrorException()
        }

        const [authError] = performDeepAuthorization(
          txCtx,
          brand.company?.id ?? brand.id,
        )
        if (authError) throw new ForbiddenException()

        const [deleteSystemLogoError] = await this.blobRepository.delete(
          txCtx,
          brand.systemLogoID,
        )

        if (deleteSystemLogoError) {
          this.logger.error(
            txCtx,
            `ocorreu um erro ao excluir a logo do sistema da marca ${id}`,
            deleteSystemLogoError,
          )
          throw new InternalServerErrorException()
        }

        const [deleteReportLogoError] = await this.blobRepository.delete(
          txCtx,
          brand.reportLogoID,
        )
        if (deleteReportLogoError) {
          this.logger.error(
            txCtx,
            `ocorreu um erro ao excluir a logo do relatório da marca ${id}`,
            deleteReportLogoError,
          )
          throw new InternalServerErrorException()
        }

        const [deleteError] = await this.brandRepository.delete(txCtx, id)
        if (deleteError) {
          this.logger.error(
            txCtx,
            `ocorreu um erro ao excluir a marca ${id}`,
            deleteError,
          )
          throw new InternalServerErrorException()
        }
      },
    )
  }
}
