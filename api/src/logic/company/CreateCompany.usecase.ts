import {
  BaseModel,
  Context,
  emptyResult,
  Errors,
  InvalidInputError,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { Brand, BrandDAO } from '@/domain/Brand'
import { Company, CompanyCompetitorDAO, CompanyDAO } from '@/domain/Company'
import { QuoteDAO, QuoteType } from '@/domain/Quote'

import { CompanyUsersDAO } from '@/domain/CompanyUsers'
import { PromptRuleDAO } from '@/domain/PromptRule'
import { Logger } from '@/domain/shared/Logger'
import { UserRole } from '@/domain/User'
import { CreateBrandInput } from '../brand/CreateBrand.usecase'
import { CreateFileInput } from '../CreateFileInput.usecase'
import { InsertDefaultNeutralRulesUseCase } from '../promptRule/InsertDefaultNeutralRules.usecase'
import { IDGenerator } from '../shared'
import { checkImageDimensions } from '../utils/check-image-dimension'

export type CreateCompanyBrands = Omit<CreateBrandInput, 'companyID'>

export type CreateCompanyInput = {
  name: string
  systemLogo: CreateFileInput
  reportLogo: CreateFileInput
  brands: CreateCompanyBrands[]
  isGovernmental: boolean
  hasCompetitors?: boolean
  motherID?: string
  keywords?: string
  programsAndInitiatives?: string | string[]
  advertisingCampaigns?: string | string[]
  slogans?: string | string[]
  nicknamesAndCommonNames?: string | string[]
  products?: string | string[]
  considerFavorability?: boolean
}

export class CreateCompanyUseCase {
  private readonly logger: Logger
  private readonly idGenerator: IDGenerator
  private readonly companyDAO: CompanyDAO
  private readonly companyUsersDAO: CompanyUsersDAO
  private readonly companyCompetitorDAO: CompanyCompetitorDAO
  private readonly brandDAO: BrandDAO
  private readonly blobDAO: BlobDAO
  private readonly citacaoDAO: QuoteDAO
  private readonly promptRuleDAO: PromptRuleDAO

  constructor(constructor: {
    logger: Logger
    idGenerator: IDGenerator
    companyDAO: CompanyDAO
    companyUsersDAO: CompanyUsersDAO
    companyCompetitorDAO: CompanyCompetitorDAO
    brandDAO: BrandDAO
    blobDAO: BlobDAO
    citacaoDAO: QuoteDAO
    promptRuleDAO: PromptRuleDAO
  }) {
    this.logger = constructor.logger
    this.idGenerator = constructor.idGenerator
    this.companyDAO = constructor.companyDAO
    this.companyUsersDAO = constructor.companyUsersDAO
    this.companyCompetitorDAO = constructor.companyCompetitorDAO
    this.brandDAO = constructor.brandDAO
    this.blobDAO = constructor.blobDAO
    this.citacaoDAO = constructor.citacaoDAO
    this.promptRuleDAO = constructor.promptRuleDAO
  }

  async execute(
    ctx: Context,
    input: CreateCompanyInput,
  ): PromisedResult<Company> {
    const [buildCompanyError, company] = await this.buildCompany(ctx, input)
    if (buildCompanyError) return [buildCompanyError]

    const [citacaoError] = await this.saveCitacoes(ctx, company.id, input)
    if (citacaoError) {
      this.logger.error(
        ctx,
        'failed to save citations for company',
        citacaoError,
      )
      return [citacaoError]
    }

    for (const brand of input.brands) {
      const [buildBrandError] = await this.buildBrand(
        ctx,
        company.internalID,
        brand,
      )
      if (buildBrandError) return [buildBrandError]
    }

    const insertDefaultNeutralRulesUseCase =
      new InsertDefaultNeutralRulesUseCase({
        logger: this.logger,
        companyDAO: this.companyDAO,
        promptRuleDAO: this.promptRuleDAO,
      })

    const [neutralRulesError] = await insertDefaultNeutralRulesUseCase.execute(
      ctx,
      {
        companyID: company.id,
      },
    )

    if (neutralRulesError) {
      this.logger.info(
        ctx,
        `Failed to create default neutral rules for company ${company.id}`,
      )
    }

    return [undefined, company]
  }

  private async buildCompany(
    ctx: Context,
    input: CreateCompanyInput,
  ): PromisedResult<Company> {
    const idFields: any[] = [
      input.name,
      input.systemLogo.mime,
      input.reportLogo.mime,
    ]
    if (input.hasCompetitors) idFields.push(input.hasCompetitors)
    if (input.keywords) idFields.push(input.keywords)
    if (input.motherID) idFields.push(input.motherID)

    const id = this.idGenerator.deterministic(...idFields)
    const [companyError, existingCompany] = await this.companyDAO.fetchOne(
      ctx,
      { id },
    )
    if (companyError) {
      this.logger.error(ctx, 'failed to fetch company', companyError)
      if (!Errors.matchError(companyError, ResourceNotFoundError)) {
        return [companyError]
      }
    }
    if (existingCompany) {
      this.logger.error(ctx, 'failed to create company: company already exists')
      return [new InvalidInputError('Empresa já cadastrada')]
    }

    const [validationError] = await checkImageDimensions(
      input.systemLogo.content,
      417,
      128,
    )
    if (validationError) return [validationError]

    const [validationErrorr] = await checkImageDimensions(
      input.reportLogo.content,
      417,
      128,
    )
    if (validationErrorr) return [validationErrorr]

    const systemLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.systemLogo.content),
      mime: input.systemLogo.mime,
    }
    const [saveSystemLogoError] = await this.blobDAO.save(ctx, systemLogo)
    if (saveSystemLogoError) {
      this.logger.error(
        ctx,
        'failed to create system logo for company',
        saveSystemLogoError,
      )
      return [saveSystemLogoError]
    }

    const reportLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.reportLogo.content),
      mime: input.reportLogo.mime,
    }
    const [saveReportLogoError] = await this.blobDAO.save(ctx, reportLogo)
    if (saveReportLogoError) {
      this.logger.error(
        ctx,
        'failed to create report logo for company',
        saveReportLogoError,
      )
      return [saveReportLogoError]
    }

    const companyBaseModel: BaseModel<Company> = {
      id: id,
      name: input.name,
      isGovernmental: input.isGovernmental,
      hasCompetitors: input.hasCompetitors ?? false,
      keywords: input.keywords ?? '',
      considerFavorability: input.considerFavorability ?? false,
      excludedFavorabilityDataSources: [],
      systemLogoID: systemLogo.id,
      reportLogoID: reportLogo.id,
    }

    if (!input.motherID) {
      const [error, savedCompany] = await this.companyDAO.save(
        ctx,
        companyBaseModel,
      )
      if (error) {
        this.logger.error(ctx, 'failed to create company', error)
        return [error]
      }

      const [companyAccessError] = await this.enableAccessToCurrentCompany(
        ctx,
        id,
      )
      if (companyAccessError) return [companyAccessError]
      return [undefined, savedCompany]
    }

    companyBaseModel.hasCompetitors = false
    const [findMotherError, mother] = await this.companyDAO.fetchOne(ctx, {
      id: input.motherID,
    })
    if (findMotherError) {
      this.logger.error(
        ctx,
        'failed to create company: failed to fetch mother company',
        findMotherError,
      )
      return [findMotherError]
    }
    companyBaseModel.owner = mother

    const [error, savedCompany] = await this.companyDAO.insertCompetitor(
      ctx,
      companyBaseModel,
    )
    if (error) {
      this.logger.error(ctx, 'failed to create competitor', error)
      return [error]
    }
    return [undefined, savedCompany]
  }

  private async buildBrand(
    ctx: Context,
    companyInternalID: number,
    input: CreateCompanyBrands,
  ): PromisedResult<void> {
    const id = this.idGenerator.deterministic(
      companyInternalID,
      input.name,
      input.systemLogo.mime,
    )

    const systemLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.systemLogo.content),
      mime: input.systemLogo.mime,
    }
    const [saveSystemLogoError] = await this.blobDAO.save(ctx, systemLogo)
    if (saveSystemLogoError) return [saveSystemLogoError]

    const reportLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(input.reportLogo.content),
      mime: input.reportLogo.mime,
    }
    const [saveReportLogoError] = await this.blobDAO.save(ctx, reportLogo)
    if (saveReportLogoError) return [saveReportLogoError]

    const brandBaseModel: BaseModel<Brand> = {
      id,
      name: input.name,
      companyInternalID: companyInternalID,
      systemLogoID: systemLogo.id,
      reportLogoID: reportLogo.id,
    }

    const [error] = await this.brandDAO.save(ctx, brandBaseModel)
    if (error) return [error]

    return emptyResult
  }

  private async saveCitacoes(
    ctx: Context,
    companyId: string,
    input: CreateCompanyInput,
  ): PromisedResult<void> {
    const citacoes = [
      {
        type: QuoteType.PROGRAMAS_E_INICIATIVAS,
        tags: input.programsAndInitiatives,
      },
      {
        type: QuoteType.CAMPANHAS_PUBLICITARIAS,
        tags: input.advertisingCampaigns,
      },
      {
        type: QuoteType.SLOGANS,
        tags: input.slogans,
      },
      {
        type: QuoteType.APELIDOS_E_NOMES_COMUNS,
        tags: input.nicknamesAndCommonNames,
      },
      {
        type: QuoteType.PRODUTOS,
        tags: input.products,
      },
    ]

    for (const citacao of citacoes) {
      if (citacao.tags) {
        const tagsString =
          Array.isArray(citacao.tags) ? citacao.tags.join(';') : citacao.tags

        if (tagsString.trim()) {
          const [error] = await this.citacaoDAO.save(ctx, {
            companyId,
            type: citacao.type,
            tags: tagsString,
          })
          if (error) return [error]
        }
      }
    }

    return emptyResult
  }

  private async enableAccessToCurrentCompany(
    ctx: Context,
    companyID: string,
  ): PromisedResult<void> {
    if (ctx.session.user.role !== UserRole.Admin) {
      const [insertCompanyUserError] = await this.companyUsersDAO.save(ctx, {
        id: this.idGenerator.deterministic(),
        userID: ctx.session.user.id,
        companyID,
        createdAt: new Date(),
      })
      if (insertCompanyUserError) return [insertCompanyUserError]
    }
    return emptyResult
  }
}
