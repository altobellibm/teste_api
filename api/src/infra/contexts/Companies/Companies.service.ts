import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import {
  CompanyResponse,
  CreateBrandRequest,
  CreateCompanyRequest,
  Paged,
  UpdateCompanyRequest,
} from '@shared/models'

import { InjectionKeys } from '@/infra/modules/injection-keys'
import { TransactionalExecutor } from '@/infra/modules/sql'

import {
  CreateCompanyBrands,
  CreateCompanyUseCase,
  ListAllCompaniesUseCase,
} from '@/logic/company'
import { IDGenerator, InvalidInputError } from '@/logic/shared'

import {
  Context,
  Errors,
  InvalidImageError,
  Paginator,
  ResourceNotFoundError,
} from '@/domain'
import { Logger } from '@/domain/shared/Logger'

import { BlobDAO } from '@/domain/BlobContent'
import { BrandDAO } from '@/domain/Brand'
import { QuoteDAO, QuoteType } from '@/domain/Quote'
import { Company, CompanyCompetitorDAO, CompanyDAO } from '@/domain/Company'
import { PromptRuleDAO } from '@/domain/PromptRule'
import { CompanyUsersDAO } from '@/domain/CompanyUsers'
import { HealthCheck, HealthCheckDAO } from '@/domain/HealthCheck'
import { performDeepAuthorizationOnAny } from '@/infra/modules/auth/Auth.guard'
import { UpdateCompanyUseCase } from '@/logic/company/UpdateCompany.usecase'

@Injectable()
export class CompaniesService {
  constructor(
    private readonly transactionExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.IDGenerator)
    private readonly idGenerator: IDGenerator,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.CompanyUsersDAO)
    private readonly companyUsersDAO: CompanyUsersDAO,
    @Inject(InjectionKeys.CompanyCompetitorDAO)
    private readonly companyCompetitorDAO: CompanyCompetitorDAO,
    @Inject(InjectionKeys.BrandDAO)
    private readonly brandDAO: BrandDAO,
    @Inject(InjectionKeys.BlobDAO)
    private readonly blobDAO: BlobDAO,
    @Inject(InjectionKeys.QuoteDAO)
    private readonly citacaoDAO: QuoteDAO,
    @Inject(InjectionKeys.PromptRuleDAO)
    private readonly promptRuleDAO: PromptRuleDAO,
    @Inject(InjectionKeys.HealthCheckDAO)
    private readonly healthCheckDAO: HealthCheckDAO,
  ) {}

  async fetchAll(
    ctx: Context,
    paginator: Paginator<Company>,
    name?: string,
    motherID?: string,
    loadHealthCheck?: boolean,
  ): Promise<Paged<CompanyResponse>> {
    const useCase = new ListAllCompaniesUseCase({
      companyDAO: this.companyDAO,
    })

    const [error, result] = await useCase.execute(ctx, {
      paginator,
      name,
      motherID,
    })

    if (error) {
      this.logger.error(ctx, 'erro ao carregar as empresas', error)

      throw new InternalServerErrorException(
        'ocorreu um erro ao listar as empresas',
      )
    }

    const [total, companies] = result

    if (!loadHealthCheck || companies.length === 0) {
      const elements = companies.map((company) => ({
        id: company.id,
        name: company.name,
        isGovernmental: company.isGovernmental,
        hasCompetitors: company.hasCompetitors,
        keywords: company.keywords,
        systemLogoID: company.systemLogoID,
        healthCheck: undefined,
      }))

      return {
        total,
        elements,
        pages: Math.ceil(total / paginator.limit),
      }
    }

    const companiesInternalIDs = companies.map((company) => company.internalID)

    const [healthCheckError, healthChecks] =
      await this.healthCheckDAO.fetchBatch(ctx, companiesInternalIDs)

    if (healthCheckError) {
      this.logger.error(
        ctx,
        'falha ao buscar os health checks em lote',
        healthCheckError,
      )
    }

    const healthCheckMap = new Map<number, HealthCheck>(
      healthChecks?.map((hc) => [hc.companyInternalID!, hc]) ?? [],
    )

    const elements = companies.map((company) => {
      const healthCheck = healthCheckMap.get(company.internalID)

      return {
        id: company.id,
        name: company.name,
        isGovernmental: company.isGovernmental,
        hasCompetitors: company.hasCompetitors,
        keywords: company.keywords,
        systemLogoID: company.systemLogoID,
        healthCheck:
          healthCheck ?
            {
              isHealthy: healthCheck.isHealthy,
              isBrandsChecked: healthCheck.isBrandsChecked,
              isGroupsChecked: healthCheck.isGroupsChecked,
              isThemesChecked: healthCheck.isThemesChecked,
              isChannelsChecked: healthCheck.isChannelsChecked,
              isCompetitorsChecked: healthCheck.isCompetitorsChecked,
              isMakerChecked: healthCheck.isMakerChecked,
              isClipperChecked: healthCheck.isClipperChecked,
              isPublisherChecked: healthCheck.isPublisherChecked,
              isPromptChecked: healthCheck.isPromptChecked,
              isKeyMessagesChecked: healthCheck.isKeyMessagesChecked,
            }
          : undefined,
      }
    })

    return {
      total,
      elements,
      pages: Math.ceil(total / paginator.limit),
    }
  }

  async create(
    ctx: Context,
    request: CreateCompanyRequest,
  ): Promise<CompanyResponse> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<CompanyResponse> => {
        const useCase = new CreateCompanyUseCase({
          logger: this.logger,
          idGenerator: this.idGenerator,
          companyDAO: this.companyDAO,
          companyUsersDAO: this.companyUsersDAO,
          companyCompetitorDAO: this.companyCompetitorDAO,
          brandDAO: this.brandDAO,
          blobDAO: this.blobDAO,
          citacaoDAO: this.citacaoDAO,
          promptRuleDAO: this.promptRuleDAO,
        })

        const createCompanyBrandInputs: CreateCompanyBrands[] =
          request.brands.map(
            (item: CreateBrandRequest): CreateCompanyBrands => ({
              name: item.name,
              systemLogo: item.systemLogo,
              reportLogo: item.reportLogo,
            }),
          )

        const [error, company] = await useCase.execute(txCtx, {
          ...request,
          brands: createCompanyBrandInputs,
        })
        if (error) {
          if (Errors.matchError(error, InvalidInputError)) {
            throw new BadRequestException()
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          throw new InternalServerErrorException()
        }
        return {
          id: company.id,
          name: company.name,
          isGovernmental: company.isGovernmental,
          hasCompetitors: company.hasCompetitors,
          systemLogoID: company.systemLogoID,
          keywords: company.keywords,
        }
      },
    )
  }

  async update(
    ctx: Context,
    id: string,
    request: UpdateCompanyRequest,
  ): Promise<CompanyResponse> {
    return this.transactionExecutor.exec<CompanyResponse>(
      ctx,
      async (txCtx: Context): Promise<CompanyResponse> => {
        const useCase = new UpdateCompanyUseCase({
          blobDAO: this.blobDAO,
          brandDAO: this.brandDAO,
          companyDAO: this.companyDAO,
          citacaoDAO: this.citacaoDAO,
          idGenerator: this.idGenerator,
        })
        const [error, updatedCompany] = await useCase.execute(txCtx, {
          id,
          ...request,
        })
        if (error) {
          this.logger.error(
            txCtx,
            `failed to update company with id: ${id}`,
            error,
          )
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new BadRequestException()
          }
          if (Errors.matchError(error, InvalidImageError)) {
            throw new UnprocessableEntityException(error.message)
          }
          throw new InternalServerErrorException()
        }

        const [quotesError, quotes] = await this.citacaoDAO.fetchByCompanyId(
          txCtx,
          id,
        )
        let programsAndInitiatives: string | undefined
        let advertisingCampaigns: string | undefined
        let slogans: string | undefined
        let nicknamesAndCommonNames: string | undefined
        let products: string | undefined

        if (!quotesError && quotes) {
          for (const quote of quotes) {
            switch (quote.type) {
              case QuoteType.PROGRAMAS_E_INICIATIVAS:
                programsAndInitiatives = quote.tags
                break
              case QuoteType.CAMPANHAS_PUBLICITARIAS:
                advertisingCampaigns = quote.tags
                break
              case QuoteType.SLOGANS:
                slogans = quote.tags
                break
              case QuoteType.APELIDOS_E_NOMES_COMUNS:
                nicknamesAndCommonNames = quote.tags
                break
              case QuoteType.PRODUTOS:
                products = quote.tags
                break
            }
          }
        }

        return {
          id: updatedCompany.id,
          name: updatedCompany.name,
          isGovernmental: updatedCompany.isGovernmental,
          hasCompetitors: updatedCompany.hasCompetitors,
          keywords: updatedCompany.keywords,
          systemLogoID: updatedCompany.systemLogoID,
          reportLogoID: updatedCompany.reportLogoID,
          considerFavorability: updatedCompany.considerFavorability,
          programsAndInitiatives,
          advertisingCampaigns,
          slogans,
          nicknamesAndCommonNames,
          products,
        }
      },
    )
  }

  async fetchCompanyDetails(
    ctx: Context,
    companyID: string,
  ): Promise<CompanyResponse> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<CompanyResponse> => {
        const [error, company] = await this.companyDAO.fetchOne(txCtx, {
          id: companyID,
        })
        if (error) {
          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }
          throw new InternalServerErrorException()
        }

        const [authError] = performDeepAuthorizationOnAny(
          ctx,
          ...[companyID, ...(company?.owner?.id ? [company.owner.id] : [])],
        )
        if (authError) throw new ForbiddenException()

        const [healthCheckError, healthCheck] = await this.healthCheckDAO.fetch(
          txCtx,
          company.internalID,
        )

        const [countsError, counts] = await this.companyDAO.fetchCounts(
          ctx,
          companyID,
        )
        if (countsError) {
          throw new InternalServerErrorException()
        }
        if (healthCheckError) throw new InternalServerErrorException()

        const [quotesError, quotes] = await this.citacaoDAO.fetchByCompanyId(
          txCtx,
          companyID,
        )
        let programsAndInitiatives: string | undefined
        let advertisingCampaigns: string | undefined
        let slogans: string | undefined
        let nicknamesAndCommonNames: string | undefined
        let products: string | undefined

        if (!quotesError && quotes) {
          for (const quote of quotes) {
            switch (quote.type) {
              case QuoteType.PROGRAMAS_E_INICIATIVAS:
                programsAndInitiatives = quote.tags
                break
              case QuoteType.CAMPANHAS_PUBLICITARIAS:
                advertisingCampaigns = quote.tags
                break
              case QuoteType.SLOGANS:
                slogans = quote.tags
                break
              case QuoteType.APELIDOS_E_NOMES_COMUNS:
                nicknamesAndCommonNames = quote.tags
                break
              case QuoteType.PRODUTOS:
                products = quote.tags
                break
            }
          }
        }

        return {
          id: company.id,
          name: company.name,
          isGovernmental: company.isGovernmental,
          hasCompetitors: company.hasCompetitors,
          motherID: company.owner?.id,
          keywords: company.keywords,
          systemLogoID: company.systemLogoID,
          reportLogoID: company.reportLogoID,
          considerFavorability: company.considerFavorability,
          excludedFavorabilityDataSources:
            company.excludedFavorabilityDataSources,
          programsAndInitiatives,
          advertisingCampaigns,
          slogans,
          nicknamesAndCommonNames,
          products,
          counts,
          healthCheck: {
            isHealthy: healthCheck.isHealthy,
            isBrandsChecked: healthCheck.isBrandsChecked,
            isGroupsChecked: healthCheck.isGroupsChecked,
            isThemesChecked: healthCheck.isThemesChecked,
            isChannelsChecked: healthCheck.isChannelsChecked,
            isCompetitorsChecked: healthCheck.isCompetitorsChecked,
            isMakerChecked: healthCheck.isMakerChecked,
            isClipperChecked: healthCheck.isClipperChecked,
            isPublisherChecked: healthCheck.isPublisherChecked,
            isPromptChecked: healthCheck.isPromptChecked,
            isKeyMessagesChecked: healthCheck.isKeyMessagesChecked,
          },
        }
      },
    )
  }
}
