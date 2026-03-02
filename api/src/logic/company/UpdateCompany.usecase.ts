import { Context, PromisedResult, emptyResult } from '@/domain'
import { Blob, BlobDAO } from '@/domain/BlobContent'
import { QuoteDAO, QuoteType } from '@/domain/Quote'
import { Company, CompanyDAO } from '@/domain/Company'
import { CreateFileInput } from '../CreateFileInput.usecase'
import { IDGenerator } from '../shared'
import { Brand, BrandDAO } from '@/domain/Brand'
import { checkImageDimensions } from '../utils/check-image-dimension'

export type UpdateCompanyInput = {
  id: string
  name?: string
  systemLogo?: CreateFileInput
  reportLogo?: CreateFileInput
  isGovernmental?: boolean
  hasCompetitors?: boolean
  keywords?: string
  considerFavorability?: boolean
  programsAndInitiatives?: string | string[]
  advertisingCampaigns?: string | string[]
  slogans?: string | string[]
  nicknamesAndCommonNames?: string | string[]
  products?: string | string[]
}

export class UpdateCompanyUseCase {
  private readonly blobDAO: BlobDAO
  private readonly brandDAO: BrandDAO
  private readonly companyDAO: CompanyDAO
  private readonly citacaoDAO: QuoteDAO
  private readonly idGenerator: IDGenerator

  constructor(constructor: {
    blobDAO: BlobDAO
    brandDAO: BrandDAO
    companyDAO: CompanyDAO
    citacaoDAO: QuoteDAO
    idGenerator: IDGenerator
  }) {
    this.companyDAO = constructor.companyDAO
    this.blobDAO = constructor.blobDAO
    this.brandDAO = constructor.brandDAO
    this.citacaoDAO = constructor.citacaoDAO
    this.idGenerator = constructor.idGenerator
  }

  async execute(
    ctx: Context,
    input: UpdateCompanyInput,
  ): PromisedResult<Company> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: input.id,
    })
    if (companyError) return [companyError]

    const [currSystemLogo, currRerportLogo] = [
      company.systemLogoID,
      company.reportLogoID,
    ]

    const updateData: Partial<Company> = {}
    if (input.name) updateData.name = input.name
    if (input.keywords) updateData.keywords = input.keywords
    if (input.isGovernmental !== undefined)
      updateData.isGovernmental = input.isGovernmental
    if (input.hasCompetitors !== undefined)
      updateData.hasCompetitors = input.hasCompetitors
    if (input.considerFavorability !== undefined)
      updateData.considerFavorability = input.considerFavorability

    let newSystemLogoID: string | undefined
    let newReportLogoID: string | undefined

    if (input.systemLogo) {
      const [validationError] = await checkImageDimensions(
        input.systemLogo.content,
        417,
        128,
      )
      if (validationError) return [validationError]

      const [systemLogoError, systemLogoID] = await this.processLogo(
        ctx,
        input.systemLogo,
      )
      if (systemLogoError) return [systemLogoError]
      updateData.systemLogoID = systemLogoID
      newSystemLogoID = systemLogoID
    }

    if (input.reportLogo) {
      const [validationErrorr] = await checkImageDimensions(
        input.reportLogo.content,
        417,
        128,
      )
      if (validationErrorr) return [validationErrorr]

      const [reportLogoError, reportLogoID] = await this.processLogo(
        ctx,
        input.reportLogo,
      )
      if (reportLogoError) return [reportLogoError]
      updateData.reportLogoID = reportLogoID
      newReportLogoID = reportLogoID
    }

    let updatedCompany = company

    if (Object.keys(updateData).length > 0) {
      const [updateError, companyUpdateResult] = await this.companyDAO.update(
        ctx,
        input.id,
        updateData,
      )
      if (updateError) return [updateError]
      updatedCompany = companyUpdateResult
    }

    const [citacaoError] = await this.updateCitacoes(ctx, input.id, input)
    if (citacaoError) return [citacaoError]

    if (newSystemLogoID || newReportLogoID) {
      const filter = { companyInternalID: company.internalID }
      const [brandsError, brandsPaginated] = await this.brandDAO.fetchMany(
        ctx,
        filter,
      )
      if (brandsError) return [brandsError]
      const [, brands] = brandsPaginated

      for (const brand of brands) {
        const updateBrand: Partial<Brand> = { id: brand.id }
        if (newSystemLogoID) {
          updateBrand.systemLogoID = newSystemLogoID
        }
        if (newReportLogoID) {
          updateBrand.reportLogoID = newReportLogoID
        }
        const [updateBrandError] = await this.brandDAO.update(ctx, updateBrand)
        if (updateBrandError) return [updateBrandError]
      }
    }

    if (input.systemLogo) {
      const [deleteLogoError] = await this.blobDAO.delete(ctx, currSystemLogo)
      if (deleteLogoError) return [deleteLogoError]
    }

    if (input.reportLogo) {
      const [deleteLogoError] = await this.blobDAO.delete(ctx, currRerportLogo)
      if (deleteLogoError) return [deleteLogoError]
    }

    return [undefined, updatedCompany]
  }

  private async processLogo(
    ctx: Context,
    logoInput: CreateFileInput,
  ): PromisedResult<string> {
    if (!logoInput.content.startsWith('data:image/')) {
      return [undefined, logoInput.content]
    }

    const newLogo: Blob = {
      id: this.idGenerator.deterministic(),
      content: Buffer.from(logoInput.content),
      mime: logoInput.mime,
    }

    const [saveError] = await this.blobDAO.save(ctx, newLogo)
    if (saveError) return [saveError]

    return [undefined, newLogo.id]
  }

  private async updateCitacoes(
    ctx: Context,
    companyId: string,
    input: UpdateCompanyInput,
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
      if (citacao.tags !== undefined) {
        const tagsString =
          Array.isArray(citacao.tags) ? citacao.tags.join(';') : citacao.tags

        if (tagsString && tagsString.trim()) {
          const [updateError] = await this.citacaoDAO.update(
            ctx,
            companyId,
            citacao.type,
            tagsString,
          )
          if (updateError) {
            const [saveError] = await this.citacaoDAO.save(ctx, {
              companyId,
              type: citacao.type,
              tags: tagsString,
            })
            if (saveError) return [saveError]
          }
        } else {
          const [deleteError] = await this.citacaoDAO.delete(
            ctx,
            companyId,
            citacao.type,
          )
          if (deleteError) return [deleteError]
        }
      }
    }

    return emptyResult
  }
}
